import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { instant, validTiming } from "./stop-time.ts";

describe("stop times", () => {
  test("a cleared time field is not a time", () => {
    assert.equal(validTiming("", 60), false);
    assert.equal(validTiming("24:00", 60), false);
    assert.equal(validTiming("9:00", 60), false);
  });

  test("a length is a whole number of minutes, five to twelve hours", () => {
    assert.equal(validTiming("09:00", 60), true);
    for (const minutes of [0, 4, 721, 7.5, Number.NaN]) {
      assert.equal(validTiming("09:00", minutes), false);
    }
  });

  test("every time that is valid can be made an instant", () => {
    for (const hhmm of ["00:00", "09:30", "23:59"]) {
      assert.ok(validTiming(hhmm, 60));
      assert.doesNotThrow(() => instant("2026-09-16", hhmm));
    }
    assert.equal(instant("2026-09-16", "02:00"), "2026-09-15T22:00:00.000Z");
  });
});
