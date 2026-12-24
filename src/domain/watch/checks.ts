// Whether the watch has really looked. A quiet briefing may say "all clear"
// only when it has: nothing found and nothing asked leave the same empty table,
// so the pipeline records its successes and this reads them.

/** The matcher's name among the checks. The rest are sources. */
export const MATCH_CHECK = "match";

/**
 * How old a check may be and still count. The pipeline runs hourly, so this
 * forgives two missed runs and no more.
 */
export const CHECK_FRESH_HOURS = 3;

export type LastChecks = {
  /** Each region the trip is in soon, and when its weather was last had. */
  regions: { slug: string; sensedAt: string | null }[];
  matchedAt: string | null;
};

const isFresh = (at: string | null, now: Date): boolean =>
  at !== null && +now - Date.parse(at) <= CHECK_FRESH_HOURS * 3_600_000;

/**
 * True when every region's weather and the matcher are both recent. A record
 * that is missing counts as not checked, and so does a trip whose stops are in
 * no region at all: nobody asked about its weather.
 */
export const recentlyChecked = (last: LastChecks, now: Date): boolean =>
  isFresh(last.matchedAt, now) &&
  last.regions.length > 0 &&
  last.regions.every((r) => isFresh(r.sensedAt, now));
