import { recordCheck } from "../dal/checks.ts";
import {
  openEvents,
  purgeExpiredEvents,
  regionsToSense,
  reopenMatches,
  type SenseRegion,
  updateEvent,
  upsertEvent,
} from "../dal/events.ts";
import { inParallel } from "../domain/in-parallel.ts";
import {
  dedupeKey,
  severityRank,
  weatherKinds,
} from "../domain/watch/event.ts";
import {
  continueSpells,
  DEFAULT_HORIZON_HOURS,
  detectWeather,
  type Forecaster,
  SOURCE,
} from "../domain/watch/weather.ts";
import { openMeteo } from "../infra/open-meteo.ts";

// Stage 1. Poll each source once per region containing a live trip, never once
// per trip: the difference between O(sources x regions), which is flat as trips
// grow, and O(trips x sources), which dies at a few thousand and spends most of
// its money re-fetching the same Kazbegi forecast for eighty people.
//
// Nothing here decides whether anyone cares. The detector says what the weather
// is doing, the match query works out who it reaches, and only then does a
// model see anything.

export type RegionReport = {
  region: string;
  trips: number;
  /** Events written or refreshed. */
  events: number;
  /** Events that got worse since the last forecast, and so are judged again. */
  escalated: number;
  error?: string;
};

export type SenseReport = {
  regions: number;
  events: number;
  escalated: number;
  failed: number;
  /** Expired events forgotten on the way past. */
  purged: number;
  byRegion: RegionReport[];
  ms: number;
};

/**
 * How long an event outlives its own window. Long enough to explain an
 * intervention someone is still looking at, short enough that the table stays
 * the size of the weather rather than the size of the year.
 */
export const EVENT_RETENTION_DAYS = 30;

/**
 * One region failing is that region's bad hour. Every region failing is the
 * source being down, and a run that got nothing must not look like one that
 * found nothing.
 */
export const everyRegionFailed = (
  report: Pick<SenseReport, "regions" | "failed">,
): boolean => report.regions > 0 && report.failed === report.regions;

/**
 * Regions asked about at once. One at a time, a slow provider and sixty regions
 * would outlast the function; all at once would meet its rate limit.
 */
const REGIONS_AT_ONCE = 5;

export type SenseDeps = {
  forecast?: Forecaster;
  horizonHours?: number;
  now?: () => Date;
};

async function senseRegion(
  region: SenseRegion,
  forecast: Forecaster,
  horizonHours: number,
  observedAt: string,
): Promise<RegionReport> {
  const base = { region: region.slug, trips: region.trips };
  let events = 0;
  let escalated = 0;

  const hourly = await forecast(region.pollPoint, horizonHours);
  const spells = continueSpells(
    detectWeather(hourly, { observedAt, horizonHours }),
    await openEvents(SOURCE, weatherKinds, region.slug, observedAt),
    observedAt,
  );
  for (const { draft, continues } of spells) {
    const written = continues
      ? await updateEvent(continues, draft, observedAt)
      : await upsertEvent(draft, {
          regionSlug: region.slug,
          observedAt,
          dedupeKey: dedupeKey(draft, region.slug),
        });
    if (!written) continue;
    events++;

    // An hourly re-forecast is deliberately collapsed onto one row. That is right until the forecast gets worse: a spell judged as
    // drizzle must not keep that verdict once it is a downpour.
    if (
      written.previousSeverity &&
      severityRank(draft.severity) > severityRank(written.previousSeverity)
    ) {
      escalated += await reopenMatches(written.id);
    }
  }

  // Last, so a region counts as checked only once its events are stored.
  await recordCheck(SOURCE, observedAt, region.slug);
  return { ...base, events, escalated };
}

/**
 * One cycle of the weather detector. A region that fails is reported and the
 * rest still run: a forecast provider returning 503 for one point must not cost
 * the whole country its hour.
 */
export async function senseWeather(deps: SenseDeps = {}): Promise<SenseReport> {
  const started = Date.now();
  const forecast = deps.forecast ?? openMeteo;
  const horizonHours = deps.horizonHours ?? DEFAULT_HORIZON_HOURS;
  const observedAt = (deps.now?.() ?? new Date()).toISOString();

  const regions = await regionsToSense(horizonHours);
  const byRegion = await inParallel(
    regions,
    REGIONS_AT_ONCE,
    async (region): Promise<RegionReport> => {
      try {
        return await senseRegion(region, forecast, horizonHours, observedAt);
      } catch (error) {
        return {
          region: region.slug,
          trips: region.trips,
          events: 0,
          escalated: 0,
          error: (error as Error).message,
        };
      }
    },
  );

  const failed = byRegion.filter((r) => r.error).length;
  // No live trip anywhere is a run that worked: there was nobody to ask for.
  if (!everyRegionFailed({ regions: regions.length, failed })) {
    await recordCheck(SOURCE, observedAt);
  }

  // Housekeeping belongs to the loop that creates the rows. Events an
  // intervention cites are kept whatever their age (src/dal/events.ts).
  const purged = await purgeExpiredEvents(EVENT_RETENTION_DAYS);

  return {
    regions: regions.length,
    purged,
    events: byRegion.reduce((n, r) => n + r.events, 0),
    escalated: byRegion.reduce((n, r) => n + r.escalated, 0),
    failed,
    byRegion,
    ms: Date.now() - started,
  };
}
