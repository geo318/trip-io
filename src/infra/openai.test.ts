import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, mock, test } from "node:test";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { generateJson, QUEUED_CALL } from "./openai.ts";

// The SDK retries inside one call, so what a job can spend on the provider is
// only visible by counting the requests that leave.

const call = {
  purpose: "judge" as const,
  instructions: "x",
  input: [{ role: "user" as const, content: "x" }],
  format: zodTextFormat(z.object({ a: z.string() }), "x"),
  effort: "low" as const,
};

describe("generateJson", () => {
  let requests = 0;

  beforeEach(() => {
    process.env.OPENAI_API_KEY = "test";
    // Recording the call is allowed to fail, and here it must: no test writes.
    delete process.env.DATABASE_URL;
    mock.method(console, "error", () => {});
    requests = 0;
  });
  afterEach(() => mock.restoreAll());

  test("a queued call gets one second chance and leaves the rest to the queue", async () => {
    // The client keeps the `fetch` it was made with, so one stub serves both.
    mock.method(globalThis, "fetch", async () => {
      requests++;
      return new Response("{}", {
        status: 503,
        headers: { "retry-after-ms": "1" },
      });
    });
    await assert.rejects(generateJson({ ...call, limits: QUEUED_CALL }));
    assert.equal(requests, 2);

    requests = 0;
    await assert.rejects(generateJson(call));
    assert.equal(requests, 4, "a call inside a request keeps its three");
  });

  test("two attempts fit well inside the 300 s a function has", () => {
    const worst = QUEUED_CALL.timeout * (QUEUED_CALL.maxRetries + 1);
    assert.ok(worst <= 90_000, `${worst} ms`);
  });
});
