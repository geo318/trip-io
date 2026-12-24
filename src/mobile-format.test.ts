import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { dateRange, dayKeyOf, when } from "../mobile/src/format.ts";

// The Expo app's dates (mobile/src/format.ts): Tbilisi's calendar, whatever
// the phone's own zone or locale.

describe("the phone's dates", () => {
  test("a day key is YYYY-MM-DD, padded, on Tbilisi's calendar", () => {
    assert.equal(dayKeyOf("2026-09-05T05:00:00Z"), "2026-09-05");
    // 21:00 UTC is already 01:00 the next day in Tbilisi.
    assert.equal(dayKeyOf("2026-12-31T21:00:00Z"), "2027-01-01");
    assert.equal(dayKeyOf(Date.parse("2026-02-28T19:59:00Z")), "2026-02-28");
  });

  test("a day key does not lean on how a locale writes a whole date", (t) => {
    t.mock.getter(
      Intl.DateTimeFormat.prototype,
      "format",
      () => () => "9/5/2026",
    );
    assert.equal(dayKeyOf("2026-09-05T05:00:00Z"), "2026-09-05");
  });

  test("a range on one Tbilisi day is one date", () => {
    assert.match(
      dateRange("2026-09-14T05:00:00Z", "2026-09-14T15:00:00Z"),
      /^14 Sept?$/,
    );
    assert.match(
      dateRange("2026-09-14T05:00:00Z", "2026-10-02T15:00:00Z"),
      /^14 Sept? – 2 Oct$/,
    );
  });

  test("says today and yesterday by Tbilisi's midnight", () => {
    const now = Date.parse("2026-09-16T21:00:00Z");
    assert.equal(when("2026-09-16T20:30:00Z", now), "Today 00:30");
    assert.equal(when("2026-09-16T19:30:00Z", now), "Yesterday 23:30");
  });
});
