import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { Job } from "../dal/jobs.ts";
import { BRIEFING_JOB } from "./briefing.ts";
import { drain, LAST_CHANCE_KINDS, type Queue } from "./drain.ts";
import { INTERRUPT_JOB } from "./interrupt.ts";

/** A queue in memory that writes down what was asked of it. */
function fakeQueue(kinds: string[]) {
  const waiting: Job[] = kinds.map((kind, i) => ({
    id: `j${i}`,
    kind,
    payload: {},
    attempts: 1,
  }));
  const log = {
    completed: [] as string[],
    failed: [] as string[],
    released: [] as string[],
    spared: [] as (readonly string[] | undefined)[],
  };
  const queue: Queue = {
    claim: async (limit, _worker, spared) => {
      log.spared.push(spared);
      return waiting.splice(0, limit);
    },
    complete: async (id) => {
      log.completed.push(id);
    },
    fail: async (id) => {
      log.failed.push(id);
    },
    release: async (ids) => {
      log.released.push(...ids);
    },
    buryAbandoned: async (spared) => {
      log.spared.push(spared);
      return 2;
    },
  };
  return { queue, log };
}

describe("drain", () => {
  test("a failing job is failed and the rest still run", async () => {
    const { queue, log } = fakeQueue(["bad", "good", "unknown"]);
    const report = await drain({
      queue,
      handlers: {
        good: async () => {},
        bad: async () => {
          throw new Error("no");
        },
      },
    });
    assert.deepEqual(log.completed, ["j1"]);
    assert.deepEqual(log.failed, ["j0", "j2"]);
    assert.equal(report.outOfTime, false);
    assert.equal(report.abandoned, 2);
  });

  test("gives back what it claimed and did not reach", async () => {
    const { queue, log } = fakeQueue(["slow", "slow", "slow", "slow", "slow"]);
    let clock = 0;
    const report = await drain({
      queue,
      budgetMs: 100,
      batch: 4,
      now: () => clock,
      handlers: {
        slow: async () => {
          clock += 60;
        },
      },
    });
    assert.equal(report.outOfTime, true);
    assert.deepEqual(log.completed, ["j0", "j1"]);
    // The third and fourth were claimed; the fifth never was.
    assert.deepEqual(log.released, ["j2", "j3"]);
  });

  test("the kinds with a fallback are spared one more start", async () => {
    const { queue, log } = fakeQueue([]);
    await drain({ queue, handlers: {} });
    assert.deepEqual([...LAST_CHANCE_KINDS], [BRIEFING_JOB, INTERRUPT_JOB]);
    assert.deepEqual(log.spared, [LAST_CHANCE_KINDS, LAST_CHANCE_KINDS]);
  });
});
