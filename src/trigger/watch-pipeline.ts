import { logger, schedules, task } from "@trigger.dev/sdk";
import {
  type CallStage,
  drainingFully,
  runPass,
  type StageReports,
} from "./run-stages.ts";

// The watch pipeline's clock, and only the clock.
//
// Vercel Hobby cron runs once a day and rejects anything finer at deploy time,
// which is what failed the first Phase 3 deployment. Rather than pay for Vercel
// Pro to get a timer, the timer lives here and the work stays where it already
// is: these tasks call the three `/api/cron/*` handlers over HTTP and do none
// of their work themselves.
//
// That division is deliberate. The pipeline's queue is a Postgres table drained
// inside a Vercel function (context/architecture.md), and it is built, tested
// and exercised. Moving execution here would make `job` and the drain redundant
// and is a decision worth making on evidence in Phase 5, not in passing. If it
// ever is made, `judgeMatch(matchId)` is already a plain function these tasks
// could call directly — which is what the layering was for.

/**
 * In order. Each one's output is the next one's input — except `outcomes`,
 * which reads nothing the others write and goes last only so an hour's
 * deliveries have had their chance to be answered before it looks.
 */
const STAGES = [
  "sense-weather",
  "sense-news",
  "sense-roads",
  // Reads what sense-news stored, so the events it writes are there for the
  // match that follows. Judge jobs ride along; the second drain finishes them.
  "drain",
  "road-proposals",
  "match",
  "drain",
  "outcomes",
] as const;

/**
 * The morning pass. `briefing` finds the trip-days that have one and posts a
 * job each; `drain` is what actually writes and sends them, because the
 * briefing is a model call and model calls live behind the queue.
 */
const MORNING = ["briefing", "drain"] as const;

/**
 * Hourly, which is the cadence the design actually calls for: the weather is
 * re-forecast hourly, and the finer schedules in `context/architecture.md`
 * (match every five minutes, drain every minute) are throughput settings that
 * matter at a scale this project does not have yet. It is also the fastest the
 * Trigger.dev free tier allows, so the two agree for now.
 */
const CRON = "7 * * * *";

/**
 * 07:30 in Tbilisi, written in Tbilisi's own clock rather than as 03:30 UTC.
 * Georgia does not observe daylight saving, so the two agree today; naming the
 * zone is what keeps them agreeing if that ever changes, and the whole point of
 * this schedule is the hour the traveller reads it at.
 */
const MORNING_CRON = { pattern: "30 7 * * *", timezone: "Asia/Tbilisi" };

const required = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set on this Trigger.dev environment`);
  }
  return value;
};

/**
 * One pass of the pipeline. The handlers are a sequence, not three independent
 * jobs — sense writes the events match joins, match queues the jobs drain runs
 * — so they go in one task rather than three schedules. It also costs one of
 * the free tier's ten schedules instead of three. A stage that fails does not
 * stop the rest; the pass fails at the end (src/trigger/run-stages.ts).
 */
async function runStages(
  stages: readonly string[] = STAGES,
  wrap: (call: CallStage) => CallStage = (call) => call,
): Promise<StageReports> {
  const base = required("APP_URL").replace(/\/$/, "");
  const secret = required("CRON_SECRET");

  return runPass(
    stages,
    wrap(async (stage) => {
      const response = await fetch(`${base}/api/cron/${stage}`, {
        headers: { authorization: `Bearer ${secret}` },
      });
      return {
        ok: response.ok,
        status: response.status,
        body: await response.json().catch(() => null),
      };
    }),
    // In Phase 3 the logs are the product — nothing is delivered, so this run
    // history is how the system gets watched before it may speak.
    (stage, body) => logger.info(`cron/${stage}`, { body }),
  );
}

const MORNING_MAX_S = 600;

/**
 * The morning pass drains until every briefing is written, as far as its own
 * time allows. Ten seconds short of the task's limit, so it ends by itself.
 */
const runMorning = () =>
  runStages(MORNING, (call) =>
    drainingFully(call, { limitMs: (MORNING_MAX_S - 10) * 1000 }),
  );

/**
 * The same pass, on demand. Useful from the dashboard when you want a cycle now
 * rather than at seven minutes past — which is most of what you want while the
 * pipeline is still being watched by hand.
 */
export const runWatchPipeline = task({
  id: "run-watch-pipeline",
  maxDuration: 600,
  run: async () => runStages(),
});

/** The clock. */
export const watchPipeline = schedules.task({
  id: "watch-pipeline",
  cron: CRON,
  // Generous: the drain gives itself 200s and the others are quick. This is a
  // ceiling for a hung request, not a budget anything plans against.
  maxDuration: 600,
  run: async () => runStages(),
});

/**
 * The briefing's clock, and the only delivery this product does. It is separate
 * from the hourly pass because it is a different question: the hourly one asks
 * what changed, this one asks what is worth saying, once, at the hour someone
 * is awake to read it.
 *
 * It ends in a drain of its own rather than waiting for the next hourly pass,
 * so a briefing posted at 07:30 is sent at 07:30 and not at 08:07.
 */
export const morningBriefing = schedules.task({
  id: "morning-briefing",
  cron: MORNING_CRON,
  maxDuration: MORNING_MAX_S,
  run: runMorning,
});

/**
 * Detector #6's clock. There is no feed to poll, so what runs weekly is a
 * message to the operators asking them to look at the railway's notices.
 */
export const railReminder = schedules.task({
  id: "rail-reminder",
  cron: { pattern: "0 6 * * 1", timezone: "Asia/Tbilisi" },
  maxDuration: 120,
  run: async () => runStages(["rail-reminder"]),
});

/**
 * Once a month, 04:00 Tbilisi on the 1st: read every destination's Tripadvisor
 * lists again. `tripadvisor-lists` queues a job per list; the drains, this one
 * and the hourly pass's, start the reads and keep them when they finish.
 */
export const tripadvisorLists = schedules.task({
  id: "tripadvisor-lists",
  cron: { pattern: "0 4 1 * *", timezone: "Asia/Tbilisi" },
  maxDuration: 600,
  run: async () => runStages(["tripadvisor-lists", "drain"]),
});

/** The same pass on demand, for the mornings you want to read before they happen. */
export const runMorningBriefing = task({
  id: "run-morning-briefing",
  maxDuration: MORNING_MAX_S,
  run: runMorning,
});
