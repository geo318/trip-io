import { findExternals, saveExternal } from "../dal/place-external.ts";
import { countUse } from "../dal/usage.ts";
import { chooseMatch, FAR_M } from "../domain/catalogue/enrichment.ts";
import { haversineM, type LonLat } from "../domain/geo.ts";
import { moneyOf } from "../domain/trip/costs.ts";
import { dayKey, type TripDoc } from "../domain/trip/document.ts";
import type { Constraints } from "../domain/trip/generate/constraints.ts";
import type { Candidate } from "../domain/trip/generate/plan.ts";
import {
  type KeptRates,
  rateKey,
  roomsOf,
  type StayQuery,
  type StayQuote,
  type StayRates,
  staysToPrice,
} from "../domain/trip/stay-rates.ts";
import { type Count, DAY, MINUTE, withinLimits } from "./limits.ts";

// What hotels ask on the nights a trip needs them. The one door to the price
// provider, so what may be spent and what is kept sit in one place.
//
// Which hotel a catalogue place is, is looked for once and kept (place_external):
// one listing of the hotels around answers for every place there. Prices are
// kept for a few hours, by hotel, dates and party. A price is a convenience:
// without one, because nobody lists the place, the provider is down, or the
// day's searches are spent, the place costs what its kind usually does.

/** Long enough to look at a trip twice, short enough that the price still stands. */
export const RATES_TTL_S = 6 * 3_600;
/** Searches, everyone together, per UTC day, unless the server says otherwise. */
export const RATE_SEARCHES_PER_DAY = 500;
const USER_PER_MINUTE = 20;
const USER_PER_DAY = 100;
/** When a place the provider did not have is looked for again. */
const RECHECK_MS = 30 * DAY * 1_000;
/** Places this close share one listing of the hotels around them. */
const LISTING_SPREAD_M = 15_000;
/** Listings for one request: a trip goes to more places than this rarely. */
const MAX_LISTINGS = 6;
/** A planner waits for prices this long and then plans without them. */
const PLANNING_WAIT_MS = 15_000;

export type StayRateDeps = {
  provider: StayRates;
  /** Without one nothing is kept, and every look asks the provider. */
  kept?: KeptRates;
  ttlSeconds: number;
  perDay: number;
  find: typeof findExternals;
  save: typeof saveExternal;
  count: Count;
  now: () => Date;
};

export const stayRateDefaults = (): Omit<StayRateDeps, "provider"> => ({
  ttlSeconds: RATES_TTL_S,
  perDay: RATE_SEARCHES_PER_DAY,
  find: findExternals,
  save: saveExternal,
  count: countUse,
  now: () => new Date(),
});

/** What is known of a place that sells beds. */
type Bed = {
  id: string;
  name: string;
  nameKa?: string | null;
  lonLat: LonLat;
  category: string;
};

/** Never with a message: one could carry a credential. */
const logged = (what: string, reason: string) =>
  console.error(JSON.stringify({ category: `stay-rates.${what}`, reason }));

/** Counts one call to the provider; false when it may not be made. */
const mayAsk = (userId: string | null, deps: StayRateDeps) =>
  withinLimits(
    [
      ...(userId
        ? [
            {
              key: `rates:user:${userId}:m`,
              seconds: MINUTE,
              max: USER_PER_MINUTE,
            },
            { key: `rates:user:${userId}:d`, seconds: DAY, max: USER_PER_DAY },
          ]
        : []),
      { key: "rates:all:d", seconds: DAY, max: deps.perDay },
    ],
    deps.now(),
    deps.count,
  );

/** The provider's identifier for each place it has, by place. */
async function identify(
  beds: readonly Bed[],
  userId: string | null,
  deps: StayRateDeps,
): Promise<Map<string, string>> {
  const { provider } = deps;
  const known = await deps.find(
    beds.map((b) => b.id),
    provider.provider,
  );
  const ids = new Map<string, string>();
  let unknown: Bed[] = [];
  for (const bed of beds) {
    const row = known.get(bed.id);
    if (row?.status === "matched") ids.set(bed.id, row.externalId);
    else if (
      !row ||
      deps.now().getTime() - row.checkedAt.getTime() >= RECHECK_MS
    ) {
      unknown.push(bed);
    }
  }

  for (let i = 0; i < MAX_LISTINGS && unknown.length > 0; i++) {
    const [first] = unknown;
    const here = unknown.filter(
      (b) => haversineM(b.lonLat, first.lonLat) <= LISTING_SPREAD_M,
    );
    unknown = unknown.filter((b) => !here.includes(b));
    if (!(await mayAsk(userId, deps))) break;
    const furthest = Math.max(
      ...here.map((b) => haversineM(b.lonLat, first.lonLat)),
    );
    const listing = await provider.near(first.lonLat, furthest + FAR_M);
    if (!listing.ok) {
      logged("listing", listing.reason);
      continue;
    }
    await Promise.all(
      here.map(async (bed) => {
        const match = chooseMatch(
          { ...bed, nameKa: bed.nameKa ?? null },
          listing.hotels,
        );
        if (match) ids.set(bed.id, match.id);
        // Not in a list that was cut short is not an answer.
        else if (!listing.complete) return;
        await deps.save(
          bed.id,
          provider.provider,
          match
            ? {
                status: "matched",
                externalId: match.id,
                confidence: match.confidence,
              }
            : { status: "none" },
        );
      }),
    );
  }
  return ids;
}

/** What each hotel asks for a stay, by its identifier: kept, or asked for. */
async function totalsFor(
  ids: readonly string[],
  stay: StayQuery,
  userId: string | null,
  deps: StayRateDeps,
): Promise<Map<string, number>> {
  const totals = new Map<string, number>();
  const keys = new Map(ids.map((id) => [id, rateKey(id, stay)]));
  const kept =
    (await deps.kept?.get([...keys.values()]).catch(() => null)) ?? new Map();
  const unasked: string[] = [];
  for (const [id, key] of keys) {
    const eur = kept.get(key);
    if (eur === undefined) unasked.push(id);
    else if (eur !== null) totals.set(id, eur);
  }
  // Each call is counted before it is made, and what one brought back stays
  // when the next is refused.
  const { perCall } = deps.provider;
  for (let i = 0; i < unasked.length; i += perCall) {
    if (!(await mayAsk(userId, deps))) break;
    const batch = unasked.slice(i, i + perCall);
    const answer = await deps.provider.rates(batch, stay);
    if (!answer.ok) {
      logged("rates", answer.reason);
      break;
    }
    for (const [id, eur] of answer.totals) totals.set(id, eur);
    // No room is an answer too, and is not asked for again until it is old.
    await deps.kept
      ?.set(
        new Map(
          batch.map((id) => [rateKey(id, stay), answer.totals.get(id) ?? null]),
        ),
        deps.ttlSeconds,
      )
      .catch(() => {});
  }
  return totals;
}

/**
 * What the trip's stays cost on their own dates, for its own party, where
 * somebody sells them. Never throws. Stays that have begun are not asked for.
 */
export async function stayQuotes(
  doc: TripDoc,
  places: ReadonlyMap<string, Bed>,
  userId: string | null,
  deps: StayRateDeps,
): Promise<StayQuote[]> {
  if (!deps.provider.configured) return [];
  try {
    const stays = staysToPrice(doc, dayKey(deps.now())).filter((s) =>
      places.has(s.placeId),
    );
    if (stays.length === 0) return [];
    const beds = [...new Set(stays.map((s) => s.placeId))].flatMap(
      (id) => places.get(id) ?? [],
    );
    const ids = await identify(beds, userId, deps);
    const rooms = roomsOf(moneyOf(doc.trip));
    const quotes = await Promise.all(
      stays.map(async (stay): Promise<StayQuote[]> => {
        const id = ids.get(stay.placeId);
        if (!id) return [];
        const { checkIn, nights } = stay;
        const eur = (
          await totalsFor([id], { checkIn, nights, rooms }, userId, deps)
        ).get(id);
        if (eur === undefined) return [];
        const bookUrl = deps.provider.bookingUrl(id, {
          checkIn,
          nights,
          rooms,
        });
        return [
          {
            ...stay,
            eur,
            ...(deps.provider.test ? { test: true } : {}),
            ...(bookUrl ? { bookUrl } : {}),
          },
        ];
      }),
    );
    return quotes.flat();
  } catch (error) {
    logged("stays", error instanceof Error ? error.name : "unknown");
    return [];
  }
}

/**
 * About what a night costs the party at each place a plan may sleep, to choose
 * by and to fit the budget with. Which nights go where is not planned yet, so
 * all are asked for the first: the trip itself is priced on its own dates once
 * it is made (`stayQuotes`). A test account's prices plan nobody's trip.
 * Never throws, and never holds a plan up for long.
 */
export async function nightlyPrices(
  candidates: readonly Candidate[],
  c: Pick<Constraints, "startDate" | "days" | "party">,
  userId: string | null,
  deps: StayRateDeps,
): Promise<Map<string, number>> {
  const none = new Map<string, number>();
  if (
    !deps.provider.configured ||
    deps.provider.test ||
    c.days < 2 ||
    c.startDate < dayKey(deps.now())
  ) {
    return none;
  }
  const work = async () => {
    const beds = candidates.filter(
      (p) => p.group === "lodging" && p.category !== "campground",
    );
    if (beds.length === 0) return none;
    const ids = await identify(beds, userId, deps);
    if (ids.size === 0) return none;
    const totals = await totalsFor(
      [...new Set(ids.values())],
      { checkIn: c.startDate, nights: 1, rooms: roomsOf(c.party) },
      userId,
      deps,
    );
    return new Map(
      [...ids].flatMap(([placeId, id]) => {
        const eur = totals.get(id);
        return eur === undefined ? [] : [[placeId, eur] as const];
      }),
    );
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const patience = new Promise<Map<string, number>>((resolve) => {
    timer = setTimeout(() => resolve(none), PLANNING_WAIT_MS);
  });
  try {
    return await Promise.race([work(), patience]);
  } catch (error) {
    logged("nightly", error instanceof Error ? error.name : "unknown");
    return none;
  } finally {
    clearTimeout(timer);
  }
}
