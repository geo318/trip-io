import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { buildLimits, type Count, withinLimits } from "./limits.ts";

const counter = () => {
  const used = new Map<string, number>();
  const count: Count = async (key) => {
    const n = (used.get(key) ?? 0) + 1;
    used.set(key, n);
    return n;
  };
  return { used, count };
};
const now = new Date("2026-12-24T12:00:00Z");

describe("withinLimits", () => {
  test("allows up to the limit and refuses the next", async () => {
    const { count } = counter();
    const limits = [{ key: "k", seconds: 60, max: 2 }];
    assert.equal(await withinLimits(limits, now, count), true);
    assert.equal(await withinLimits(limits, now, count), true);
    assert.equal(await withinLimits(limits, now, count), false);
  });

  test("a traveller over their own limit does not spend everyone's", async () => {
    const { used, count } = counter();
    for (let i = 0; i < 50; i++) {
      await withinLimits(buildLimits("one"), now, count);
    }
    assert.equal(used.get("build:all:d"), 5);
  });

  test("new sessions do not get past the ceiling for everyone", async () => {
    const { count } = counter();
    let allowed = 0;
    for (let i = 0; i < 600; i++) {
      if (await withinLimits(buildLimits(`guest-${i}`), now, count)) allowed++;
    }
    assert.equal(allowed, 500);
  });
});
