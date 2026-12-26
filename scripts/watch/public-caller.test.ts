import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { runHourly, runMorningPass } from "../../src/trigger/passes.ts";
import { publicCaller } from "./public-caller.ts";

type Answer = { status: number; body: unknown };

function caller(answer: (stage: string) => Answer) {
  const asked: { url: string; init?: RequestInit }[] = [];
  const lines: string[] = [];
  const call = publicCaller({
    base: "https://app.example/",
    secret: "s3cret",
    log: (line) => lines.push(line),
    fetch: (async (url: string, init?: RequestInit) => {
      asked.push({ url, init });
      const { status, body } = answer(url.split("/").at(-1) ?? "");
      return new Response(JSON.stringify(body), { status });
    }) as typeof fetch,
  });
  return { call, asked, lines };
}

describe("publicCaller", () => {
  test("asks each stage of the hourly pass, with the secret", async () => {
    const { call, asked } = caller(() => ({ status: 200, body: {} }));
    await runHourly(call);
    assert.deepEqual(
      asked.map((a) => a.url.replace("https://app.example/api/cron/", "")),
      [
        "sense-weather",
        "sense-news",
        "sense-roads",
        "drain",
        "road-proposals",
        "match",
        "drain",
        "outcomes",
      ],
    );
    assert.deepEqual(asked[0].init?.headers, {
      authorization: "Bearer s3cret",
    });
  });

  test("drains again when the first drain of the morning ran out of time", async () => {
    let drains = 0;
    const { call, asked } = caller((stage) => ({
      status: 200,
      body: stage === "drain" ? { outOfTime: ++drains === 1 } : {},
    }));
    await runMorningPass(call);
    assert.equal(asked.length, 3);
  });

  test("nothing a stage reports reaches the log or the error", async () => {
    const { call, lines } = caller((stage) => ({
      status: stage === "drain" ? 500 : 200,
      body: { tripId: "private-trip", error: "private-detail" },
    }));
    const failure = await runHourly(call).then(
      () => "",
      (e: Error) => e.message,
    );
    assert.match(failure, /drain returned 500/);
    assert.doesNotMatch(failure + lines.join("\n"), /private|s3cret/);
  });
});
