import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { recentlyChecked } from "./checks.ts";

const now = new Date("2026-10-04T03:30:00Z");
const ago = (hours: number) => new Date(+now - hours * 3_600_000).toISOString();

describe("recentlyChecked", () => {
  test("is true when every region and the matcher are recent", () => {
    const regions = [
      { slug: "kazbegi", sensedAt: ago(0.4) },
      { slug: "tbilisi", sensedAt: ago(1.4) },
    ];
    assert.equal(recentlyChecked({ regions, matchedAt: ago(0.3) }, now), true);
  });

  test("one region nobody could ask about is enough to withhold it", () => {
    for (const sensedAt of [null, ago(4)]) {
      const regions = [
        { slug: "kazbegi", sensedAt },
        { slug: "tbilisi", sensedAt: ago(0.4) },
      ];
      assert.equal(
        recentlyChecked({ regions, matchedAt: ago(0.3) }, now),
        false,
      );
    }
  });

  test("a forecast nobody matched is not a check", () => {
    const regions = [{ slug: "tbilisi", sensedAt: ago(0.4) }];
    assert.equal(recentlyChecked({ regions, matchedAt: null }, now), false);
    assert.equal(recentlyChecked({ regions, matchedAt: ago(5) }, now), false);
  });

  test("a trip in no region was never asked about", () => {
    assert.equal(
      recentlyChecked({ regions: [], matchedAt: ago(0.3) }, now),
      false,
    );
  });
});
