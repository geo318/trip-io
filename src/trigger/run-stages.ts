// One pass over a list of cron handlers, apart from the Trigger.dev task that
// runs it, so its two rules can be tested without the SDK: a stage that fails
// does not stop the ones after it, and a failure is never swallowed.

export type StageReports = Record<string, unknown>;

/** Calls one handler. Rejects when the request itself fails. */
export type CallStage = (
  stage: string,
) => Promise<{ ok: boolean; status: number; body: unknown }>;

/**
 * Runs every stage in order, then throws once if any failed.
 *
 * The stages are a sequence but not a chain: the Roads Department being down
 * says nothing about whether the queue should drain, the matcher run or the
 * outcomes be swept, and stopping at the first failure let one source's outage
 * switch off the whole watch. The throw at the end is what still turns the run
 * red, because a stage that fails silently for a week is how you discover the
 * watch layer stopped from a traveller.
 */
export async function runPass(
  stages: readonly string[],
  call: CallStage,
  log: (stage: string, body: unknown) => void = () => {},
): Promise<StageReports> {
  const reports: StageReports = {};
  const failures: string[] = [];

  for (const stage of stages) {
    try {
      const { ok, status, body } = await call(stage);
      reports[stage] = body;
      log(stage, body);
      if (!ok) {
        failures.push(`${stage} returned ${status}: ${JSON.stringify(body)}`);
      }
    } catch (error) {
      // The request never got an answer: a timeout, a reset, a DNS failure.
      failures.push(`${stage} did not answer: ${(error as Error).message}`);
    }
  }

  if (failures.length > 0) {
    throw new Error(
      `${failures.length} of ${stages.length} stages failed. ${failures.join("; ")}`,
    );
  }
  return reports;
}
