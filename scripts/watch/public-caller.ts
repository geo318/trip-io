import type { CallStage } from "../../src/trigger/run-stages.ts";

/** A drain has 200 s of its own and the platform stops any request at 300. */
const TIMEOUT_MS = 310_000;

/**
 * Calls a stage and lets nothing of its report out but whether a drain ran out
 * of time, which is what decides if it is called again. A failed stage's body
 * would otherwise be quoted in the error, in a log anyone can read.
 */
export function publicCaller(options: {
  base: string;
  secret: string;
  fetch?: typeof fetch;
  log?: (line: string) => void;
}): CallStage {
  const get = options.fetch ?? fetch;
  const log = options.log ?? console.log;
  const base = options.base.replace(/\/$/, "");
  return async (stage) => {
    const response = await get(`${base}/api/cron/${stage}`, {
      headers: { authorization: `Bearer ${options.secret}` },
      // Followed, a redirect to another host drops the header and answers 401.
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = (await response.json().catch(() => null)) as {
      outOfTime?: unknown;
    } | null;
    log(`${stage}: ${response.status}`);
    return {
      ok: response.ok,
      status: response.status,
      body: response.ok ? { outOfTime: body?.outOfTime === true } : null,
    };
  };
}
