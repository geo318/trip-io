import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, mock, test } from "node:test";
import { sendWithResend } from "./resend.ts";

const message = {
  to: "reader@example.test",
  subject: "Day 3 · all clear",
  html: "<p>x</p>",
  text: "x",
  key: "briefing/b1",
  unsubscribe: "https://trip.example/trips/t1/watch",
};

const answer = (reply: () => Response) => {
  const calls: RequestInit[] = [];
  mock.method(globalThis, "fetch", async (_url: unknown, init: RequestInit) => {
    calls.push(init);
    return reply();
  });
  return calls;
};
const refuse = (status: number, name: string) =>
  answer(() =>
    Response.json({ statusCode: status, name, message: name }, { status }),
  );

describe("sendWithResend", () => {
  beforeEach(() => {
    process.env.RESEND_API_KEY = "re_test";
    process.env.BRIEFING_FROM = "Trip <hello@trip.example>";
    // The SDK logs every refusal; these are the point of the test.
    mock.method(console, "error", () => {});
  });
  afterEach(() => mock.restoreAll());

  test("carries the idempotency key, a time limit and a way out", async () => {
    const calls = answer(() => Response.json({ id: "r1" }));
    assert.deepEqual(await sendWithResend(message), { sent: true, id: "r1" });
    const [init] = calls;
    assert.equal(
      new Headers(init.headers).get("idempotency-key"),
      "briefing/b1",
    );
    assert.ok(init.signal instanceof AbortSignal);
    const { headers } = JSON.parse(init.body as string);
    assert.equal(headers["List-Unsubscribe"], `<${message.unsubscribe}>`);
    // Promising one-click would be promising an endpoint that does not exist.
    assert.equal(headers["List-Unsubscribe-Post"], undefined);
  });

  test("the same message is the same request", async () => {
    const calls = answer(() => Response.json({ id: "r1" }));
    await sendWithResend(message);
    await sendWithResend(message);
    assert.equal(calls[0].body, calls[1].body);
  });

  for (const [status, name, retry] of [
    [429, "rate_limit_exceeded", true],
    [500, "internal_server_error", true],
    [409, "concurrent_idempotent_requests", true],
    [409, "invalid_idempotent_request", false],
    [422, "validation_error", false],
    [403, "invalid_api_key", false],
  ] as const) {
    test(`${status} ${name} is ${retry ? "" : "not "}worth retrying`, async () => {
      refuse(status, name);
      const result = await sendWithResend(message);
      assert.equal(result.sent, false);
      assert.equal(!result.sent && result.retry, retry);
    });
  }

  test("a network failure is worth retrying", async () => {
    mock.method(globalThis, "fetch", async () => {
      throw new TypeError("fetch failed");
    });
    const result = await sendWithResend(message);
    assert.equal(!result.sent && result.retry, true);
  });
});
