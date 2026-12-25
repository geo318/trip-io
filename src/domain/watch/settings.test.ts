import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { eventKinds } from "./event.ts";
import {
  CLOCK_TIME,
  type Contact,
  capForDays,
  DEFAULT_CHANNELS,
  emailRecipient,
  muteFamilies,
  tripDays,
} from "./settings.ts";

describe("the interrupt budget", () => {
  test("is 3-5 for a week, as planned", () => {
    const cap = capForDays(7);
    assert.ok(cap >= 3 && cap <= 5, `${cap} is between 3 and 5`);
  });

  test("never leaves a short trip with nothing to spend", () => {
    assert.equal(capForDays(1), 2);
    assert.equal(capForDays(2), 2);
  });

  test("does not grow without limit", () => {
    assert.equal(capForDays(30), 6);
    assert.equal(capForDays(365), 6);
  });
});

describe("trip length", () => {
  test("counts the days a trip spans", () => {
    assert.equal(tripDays("2026-10-04T00:00:00Z", "2026-10-11T00:00:00Z"), 7);
  });

  test("a single day is one day, not zero", () => {
    assert.equal(tripDays("2026-10-04T09:00:00Z", "2026-10-04T20:00:00Z"), 1);
  });
});

describe("clock times", () => {
  test("HH:MM on a 24-hour clock, nothing else", () => {
    for (const ok of ["00:00", "07:30", "22:00", "23:59"]) {
      assert.ok(CLOCK_TIME.test(ok), ok);
    }
    for (const bad of ["24:00", "7:30", "07:60", "07:30:00", "noon"]) {
      assert.ok(!CLOCK_TIME.test(bad), bad);
    }
  });
});

describe("the families a traveller can mute", () => {
  test("every one is the namespace of some event kind, and every kind has one", () => {
    const used = new Set(eventKinds.map((k) => k.split(".")[0]));
    assert.deepEqual([...used].sort(), [...muteFamilies].sort());
  });
});

describe("emailRecipient", () => {
  const reader: Contact = {
    email: "reader@example.test",
    emailVerified: true,
    isAnonymous: false,
    channels: ["briefing", "email"],
  };

  test("is the owner's address once they have asked for email", () => {
    assert.equal(emailRecipient(reader), reader.email);
  });

  test("is nobody on the default settings", () => {
    assert.equal(
      emailRecipient({ ...reader, channels: DEFAULT_CHANNELS }),
      null,
    );
  });

  test("is nobody until the address is proved theirs", () => {
    assert.equal(emailRecipient({ ...reader, emailVerified: false }), null);
  });

  test("is never a guest's placeholder, nor a trip with no owner", () => {
    assert.equal(emailRecipient({ ...reader, isAnonymous: true }), null);
    assert.equal(emailRecipient(null), null);
  });
});
