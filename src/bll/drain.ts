import { randomUUID } from "node:crypto";
import {
  buryAbandoned,
  claim,
  complete,
  fail,
  type Job,
  MAX_ATTEMPTS,
  release,
} from "../dal/jobs.ts";
import {
  BRIEFING_EMAIL_JOB,
  BRIEFING_JOB,
  sendBriefingEmail,
  writeBriefing,
} from "./briefing.ts";
import { deliverInterrupt, INTERRUPT_JOB } from "./interrupt.ts";
import { judgeMatch } from "./judge.ts";
import { JUDGE_JOB } from "./match.ts";
import { EXTRACT_JOB, extractItem } from "./news.ts";
import { proposeFromNotice, ROAD_NOTICE_JOB } from "./road-proposals.ts";
import { LISTING_JOB, listingStep } from "./tripadvisor-listings.ts";

// The twenty lines that make the system survive a spike.
//
// Vercel kills a function at 300s. Judging is N model calls against a backlog
// whose size we do not control, and a run that dies at the ceiling saves no
// partial progress. So this claims a few jobs at a time, watches the clock, and
// stops cleanly with everything it finished already committed. The next
// minute's invocation continues from where it stopped, and overlapping
// invocations are safe because `SKIP LOCKED` makes them so.

/**
 * The budget is checked between jobs, not during one, so what is left of the
 * function's 300s has to hold the longest single job: a model call at its
 * limits is a little over ninety seconds (`QUEUED_CALL`, src/infra/openai.ts).
 * Reading an article can take three in a row, which fits unless every one of
 * them runs to its limit; then the function is killed and the lock's timeout is
 * what hands the job back.
 */
export const DRAIN_BUDGET_MS = 200_000;

/** Claimed at a time. Small, so a drain that is about to stop wastes little. */
export const DRAIN_BATCH = 5;

/**
 * Kinds whose last attempt does something plainer instead of failing: a
 * briefing written without the model, an interrupt handed to the morning. If
 * the worker dies during that attempt they are started once more to do it.
 */
export const LAST_CHANCE_KINDS: readonly string[] = [
  BRIEFING_JOB,
  INTERRUPT_JOB,
];

/**
 * The job is passed alongside its payload because a handler sometimes needs to
 * know it is out of retries — see the briefing's, which would rather send a
 * plainer briefing than let the queue give up and say nothing at all.
 */
export type Handler = (payload: unknown, job: Job) => Promise<unknown>;

export const handlers: Record<string, Handler> = {
  [JUDGE_JOB]: async (payload) => {
    const { matchId } = payload as { matchId?: string };
    if (typeof matchId !== "string") {
      throw new Error("judge job has no matchId");
    }
    return judgeMatch(matchId);
  },

  // Posted by the judge when the router says wake them. Delivery asks again —
  // budget, quiet hours, whether it is still true — and on the last attempt a
  // push that cannot get through is handed to the briefing instead of lost.
  [INTERRUPT_JOB]: async (payload, job) => {
    const { matchId } = payload as { matchId?: string };
    if (typeof matchId !== "string") {
      throw new Error("interrupt job has no matchId");
    }
    return deliverInterrupt(matchId, {
      lastChance: job.attempts >= MAX_ATTEMPTS,
    });
  },

  // Posted by the 03:30 cron, one per trip-day. It is here rather than in the
  // cron handler for the same reason judging is: it calls a model, and a model
  // call belongs behind the queue that already has a time budget, a backoff and
  // a give-up. A model outage at 03:30 then costs a retry, not a morning.
  [BRIEFING_JOB]: async (payload, job) => {
    const { tripId, date } = payload as { tripId?: string; date?: string };
    if (typeof tripId !== "string" || typeof date !== "string") {
      throw new Error("briefing job needs a tripId and a date");
    }
    // `claim` returns the post-increment count, so this is the run after which
    // `fail` would mark the job given up. There is a sixth only when the worker
    // died during this one, and it is the last chance too.
    return writeBriefing(tripId, date, {
      lastChance: job.attempts >= MAX_ATTEMPTS,
    });
  },

  // Posted with the briefing it sends, when the traveller asked for email.
  [BRIEFING_EMAIL_JOB]: async (payload) => {
    const { briefingId } = payload as { briefingId?: string };
    if (typeof briefingId !== "string") {
      throw new Error("briefing-email job has no briefingId");
    }
    return sendBriefingEmail(briefingId);
  },

  // Posted by the road-notice sense loop, one per new notice from the Roads
  // Department. A model reads it; an operator approves what it proposes.
  [ROAD_NOTICE_JOB]: async (payload) => {
    const p = payload as {
      itemId?: string;
      noticeId?: number;
      status?: "restriction" | "restored" | "partial";
      publishedAt?: string;
    };
    if (!p.itemId || !p.noticeId || !p.status || !p.publishedAt) {
      throw new Error("road-notice job is missing its fields");
    }
    return proposeFromNotice({
      itemId: p.itemId,
      noticeId: p.noticeId,
      status: p.status,
      publishedAt: p.publishedAt,
    });
  },

  // Posted by the news sense loop, one per new article. Translating and
  // extracting are model calls, so they live behind the queue like every other.
  [EXTRACT_JOB]: async (payload) => {
    const { itemId } = payload as { itemId?: string };
    if (typeof itemId !== "string") {
      throw new Error("extract job has no itemId");
    }
    return extractItem(itemId);
  },

  [LISTING_JOB]: (payload) => listingStep(payload),
};

export type DrainReport = {
  claimed: number;
  completed: number;
  failed: number;
  /** Jobs given up on because every worker that started them died. */
  abandoned: number;
  /** True when the clock, not an empty queue, is why this stopped. */
  outOfTime: boolean;
  ms: number;
};

export type DrainOptions = {
  budgetMs?: number;
  batch?: number;
  worker?: string;
  now?: () => number;
  /**
   * Overrides the registry above. The queue's mechanics — claiming, the time
   * budget, backoff, giving up — are worth exercising without paying a model,
   * and `npm run smoke:watch` does exactly that.
   */
  handlers?: Record<string, Handler>;
  /** The queue itself. Replaced only by tests. */
  queue?: Queue;
};

export type Queue = {
  claim: typeof claim;
  complete: typeof complete;
  fail: typeof fail;
  release: typeof release;
  buryAbandoned: typeof buryAbandoned;
};

const postgresQueue: Queue = { claim, complete, fail, release, buryAbandoned };

export async function drain(options: DrainOptions = {}): Promise<DrainReport> {
  const budgetMs = options.budgetMs ?? DRAIN_BUDGET_MS;
  const batch = options.batch ?? DRAIN_BATCH;
  const worker = options.worker ?? randomUUID();
  const now = options.now ?? Date.now;
  const registry = options.handlers ?? handlers;
  const queue = options.queue ?? postgresQueue;

  const started = now();
  const elapsed = () => now() - started;

  let claimed = 0;
  let completed = 0;
  let failed = 0;
  let outOfTime = false;

  const abandoned = await queue.buryAbandoned(LAST_CHANCE_KINDS);

  while (elapsed() < budgetMs) {
    const jobs = await queue.claim(batch, worker, LAST_CHANCE_KINDS);
    if (jobs.length === 0) break;
    claimed += jobs.length;

    for (const [i, job] of jobs.entries()) {
      const ok = await run(job, registry, queue);
      if (ok) completed++;
      else failed++;

      if (elapsed() >= budgetMs) {
        // Anything still unclaimed simply stays in the queue, and what this
        // batch claimed but did not reach goes back to it, so the next drain
        // does not have to wait for the locks to expire.
        outOfTime = true;
        await queue.release(
          jobs.slice(i + 1).map((j) => j.id),
          worker,
        );
        break;
      }
    }
    if (outOfTime) break;
  }

  return {
    claimed,
    completed,
    failed,
    abandoned,
    outOfTime,
    ms: elapsed(),
  };
}

async function run(
  job: Job,
  registry: Record<string, Handler>,
  queue: Queue,
): Promise<boolean> {
  const handler = registry[job.kind];
  if (!handler) {
    await queue.fail(job.id, `no handler for job kind "${job.kind}"`);
    return false;
  }
  try {
    await handler(job.payload, job);
    await queue.complete(job.id);
    return true;
  } catch (error) {
    await queue.fail(job.id, (error as Error).stack ?? String(error));
    return false;
  }
}
