import { recordCheck } from "../dal/checks.ts";
import { matchEvents, queueForJudging } from "../dal/matches.ts";
import { MATCH_CHECK } from "../domain/watch/checks.ts";

// Stage 3, wired up. The join is the data layer's (src/dal/matches.ts); what
// lives here is the order: match, then queue.
//
// The matcher never calls a model. It writes rows and posts jobs, which is what
// lets it finish in a cron window whatever the backlog looks like — the drain
// handler is where the time is actually spent.

export const JUDGE_JOB = "judge";

/** Enough that a busy hour clears; small enough that one run stays bounded. */
export const MATCH_LIMIT = 500;

export type MatchReport = {
  matched: number;
  queued: number;
  ms: number;
};

export async function runMatch(limit = MATCH_LIMIT): Promise<MatchReport> {
  const started = Date.now();
  const matched = await matchEvents(limit);

  // Queued separately rather than straight from the insert, because pairs
  // reopened by an escalating forecast are also waiting and have no new row to
  // return.
  const queued = await queueForJudging(limit, JUDGE_JOB);

  // Stamped with when it began: events stored since then have not been matched.
  await recordCheck(MATCH_CHECK, new Date(started).toISOString());

  return {
    matched: matched.length,
    queued,
    ms: Date.now() - started,
  };
}
