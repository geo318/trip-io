import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { everyRegionFailed } from "./sense.ts";

describe("everyRegionFailed", () => {
  test("is the source being down, not one region's bad hour", () => {
    assert.equal(everyRegionFailed({ regions: 3, failed: 3 }), true);
    assert.equal(everyRegionFailed({ regions: 3, failed: 2 }), false);
  });

  test("an hour with no live trips is not an outage", () => {
    assert.equal(everyRegionFailed({ regions: 0, failed: 0 }), false);
  });
});
