import { sql } from "drizzle-orm";
import {
  CHECK_FRESH_HOURS,
  type LastChecks,
  MATCH_CHECK,
} from "../domain/watch/checks.ts";
import { LOOKAHEAD_HOURS } from "./briefings.ts";
import { db } from "./client.ts";

// `watch_check`: when each part of the watch last worked. Successes only, one
// row each, so it says nothing about failures except by getting old.

const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : null);

/** `region` is empty for a source as a whole, and for the matcher. */
export async function recordCheck(
  source: string,
  at: string,
  region = "",
): Promise<void> {
  await db.execute(sql`
    INSERT INTO watch_check (source, region, succeeded_at)
    VALUES (${source}, ${region}, ${at}::timestamptz)
    ON CONFLICT (source, region) DO UPDATE SET
      -- Two runs can overlap, and the older one can finish last.
      succeeded_at = GREATEST(watch_check.succeeded_at, EXCLUDED.succeeded_at)
  `);
}

/**
 * When the weather over a trip's next stops was last had, region by region, and
 * when the matcher last ran. Regions are found the way the sense loop finds
 * them (src/dal/events.ts, `regionsToSense`).
 *
 * The window stops a few hours short of the briefing's own. Sensing reaches
 * exactly as far as the briefing does, so a stop that has only just come into
 * reach has not had its turn yet, and is no reason to doubt the rest.
 */
export async function lastChecksFor(
  tripId: string,
  source: string,
  now: Date = new Date(),
): Promise<LastChecks> {
  const at = now.toISOString();
  const [regions, match] = await Promise.all([
    db.execute(sql`
      SELECT DISTINCT r.slug, c.succeeded_at
      FROM trip_node n
      JOIN region r ON ST_Intersects(r.geom, n.geom)
      LEFT JOIN watch_check c ON c.source = ${source} AND c.region = r.slug
      WHERE n.trip_id = ${tripId}
        AND n.starts_at > ${at}::timestamptz
        AND n.starts_at < ${at}::timestamptz
                          + ${`${LOOKAHEAD_HOURS - CHECK_FRESH_HOURS} hours`}::interval
    `),
    lastCheck(MATCH_CHECK),
  ]);
  return {
    regions: regions.rows.map((r) => ({
      slug: r.slug as string,
      sensedAt: iso(r.succeeded_at),
    })),
    matchedAt: match,
  };
}

/** When a source as a whole, or the matcher, last worked. Null if it never has. */
export async function lastCheck(source: string): Promise<string | null> {
  const rows = await db.execute(sql`
    SELECT succeeded_at FROM watch_check
    WHERE source = ${source} AND region = ''
  `);
  return iso(rows.rows[0]?.succeeded_at);
}
