import {
  type CallStage,
  drainingFully,
  runPass,
  type StageReports,
} from "./run-stages.ts";

// What one pass of the watch calls, and in what order. Apart from the clocks
// that start it (watch-pipeline.ts on Trigger.dev, scripts/watch/run-pass.ts on
// GitHub Actions), so that both run the same stages.

/**
 * In order. Each one's output is the next one's input — except `outcomes`,
 * which reads nothing the others write and goes last only so an hour's
 * deliveries have had their chance to be answered before it looks.
 */
export const STAGES = [
  "sense-weather",
  "sense-news",
  "sense-roads",
  // Reads what sense-news and sense-roads stored, so the events they write are
  // there for the match that follows. Judge jobs ride along; the second drain
  // finishes them.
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
export const MORNING = ["briefing", "drain"] as const;

/** How long a clock should let a whole pass run. */
export const PASS_MAX_S = 600;

export const runHourly = (
  call: CallStage,
  log?: (stage: string, body: unknown) => void,
): Promise<StageReports> => runPass(STAGES, call, log);

/**
 * The morning pass drains until every briefing is written, as far as its own
 * time allows. Ten seconds short of the limit, so it ends by itself.
 */
export const runMorningPass = (
  call: CallStage,
  log?: (stage: string, body: unknown) => void,
): Promise<StageReports> =>
  runPass(
    MORNING,
    drainingFully(call, { limitMs: (PASS_MAX_S - 10) * 1000 }),
    log,
  );
