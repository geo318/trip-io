import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  type Briefing,
  type Delivery,
  type Message,
  quietBriefing,
} from "../domain/watch/briefing.ts";
import type { Contact } from "../domain/watch/settings.ts";
import { sendBriefingEmail } from "./briefing.ts";

const document: Briefing = quietBriefing({
  tripId: "t1",
  day: { date: "2026-10-04", index: 3, stops: [] },
  now: new Date("2026-10-04T03:30:00Z"),
  checked: true,
});

const reader: Contact = {
  email: "reader@example.test",
  emailVerified: true,
  isAnonymous: false,
  channels: ["briefing", "email"],
};

/** The job against one stored briefing, with every edge a fake. */
function setUp(
  over: {
    emailSentAt?: string | null;
    contact?: Contact | null;
    answer?: Delivery;
  } = {},
) {
  const messages: Message[] = [];
  const recorded: { sent: boolean; error?: string }[] = [];
  const run = () =>
    sendBriefingEmail("b1", {
      appUrl: "https://trip.example/",
      load: async () => ({
        tripId: "t1",
        document,
        emailSentAt: over.emailSentAt ?? null,
      }),
      contact: async () => (over.contact === undefined ? reader : over.contact),
      mail: async (message) => {
        messages.push(message);
        return over.answer ?? { sent: true, id: "r1" };
      },
      record: async (_id, _to, result) => {
        recorded.push(result);
      },
    });
  return { run, messages, recorded };
}

describe("sendBriefingEmail", () => {
  test("sends once, under a key that names the briefing", async () => {
    const { run, messages, recorded } = setUp();
    assert.deepEqual(await run(), { email: "sent" });
    assert.equal(messages[0].to, reader.email);
    assert.equal(messages[0].key, "briefing/b1");
    assert.equal(
      messages[0].unsubscribe,
      "https://trip.example/trips/t1/watch",
    );
    assert.equal(recorded[0].sent, true);
  });

  test("a retry sends the very same message", async () => {
    // The provider refuses a key reused for a different body.
    const { run, messages } = setUp();
    await run();
    await run();
    assert.deepEqual(messages[0], messages[1]);
  });

  test("does nothing when it has already gone out", async () => {
    const { run, messages } = setUp({ emailSentAt: "2026-10-04T03:31:00Z" });
    assert.deepEqual(await run(), { email: "skipped", reason: "already-sent" });
    assert.equal(messages.length, 0);
  });

  test("does nothing when email was switched off since", async () => {
    const { run, messages, recorded } = setUp({
      contact: { ...reader, channels: ["briefing"] },
    });
    assert.deepEqual(await run(), { email: "skipped", reason: "not-wanted" });
    assert.equal(messages.length, 0);
    assert.equal(recorded.length, 0);
  });

  test("throws for the queue when trying again could help", async () => {
    const answer = { sent: false, error: "503", retry: true } as const;
    const { run, recorded } = setUp({ answer });
    await assert.rejects(run(), /503/);
    // Recorded as well, so a morning that never recovers says why.
    assert.equal(recorded[0].error, "503");
  });

  test("records and stops when it could not", async () => {
    const answer = { sent: false, error: "bad address", retry: false } as const;
    const { run, recorded } = setUp({ answer });
    assert.deepEqual(await run(), { email: "failed", error: "bad address" });
    assert.equal(recorded[0].sent, false);
  });
});
