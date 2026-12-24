import assert from "node:assert/strict";
import { afterEach, describe, mock, test } from "node:test";
import { openMeteo } from "./open-meteo.ts";

const answer = (response: Response) => {
  const calls: RequestInit[] = [];
  mock.method(globalThis, "fetch", async (_url: unknown, init: RequestInit) => {
    calls.push(init);
    return response;
  });
  return calls;
};

describe("openMeteo", () => {
  afterEach(() => mock.restoreAll());

  test("names the status when a gateway answers with a page, not JSON", async () => {
    answer(
      new Response("<html>Bad gateway</html>", {
        status: 502,
        statusText: "Bad Gateway",
      }),
    );
    await assert.rejects(
      openMeteo([44.8, 41.7], 48),
      /open-meteo 502: Bad Gateway/,
    );
  });

  test("passes on the reason Open-Meteo gives", async () => {
    answer(Response.json({ error: true, reason: "too many" }, { status: 429 }));
    await assert.rejects(
      openMeteo([44.8, 41.7], 48),
      /open-meteo 429: too many/,
    );
  });

  test("puts a limit on how long it waits", async () => {
    const calls = answer(Response.json({ hourly: { time: [0] } }));
    const series = await openMeteo([44.8, 41.7], 48);
    assert.deepEqual(series.time, ["1970-01-01T00:00:00.000Z"]);
    assert.ok(calls[0].signal instanceof AbortSignal);
  });
});
