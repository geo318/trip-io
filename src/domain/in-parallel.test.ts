import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { inParallel } from "./in-parallel.ts";

describe("inParallel", () => {
  test("keeps the order and never runs more than the limit at once", async () => {
    let running = 0;
    let most = 0;
    const results = await inParallel(
      Array.from({ length: 12 }, (_, i) => i),
      5,
      async (n) => {
        running++;
        most = Math.max(most, running);
        // The later items finish first, so order cannot come from timing.
        await new Promise((r) => setTimeout(r, 12 - n));
        running--;
        return n * 2;
      },
    );
    assert.deepEqual(
      results,
      Array.from({ length: 12 }, (_, i) => i * 2),
    );
    assert.equal(most, 5);
  });

  test("nothing to do is not an error", async () => {
    assert.deepEqual(await inParallel([], 5, async () => 1), []);
  });
});
