import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { type CallStage, drainingFully, runPass } from "./run-stages.ts";

const ok = (body: unknown = {}) => ({ ok: true, status: 200, body });

describe("runPass", () => {
  test("runs every stage in order and returns their reports", async () => {
    const called: string[] = [];
    const reports = await runPass(["sense", "match"], async (stage) => {
      called.push(stage);
      return ok({ stage });
    });
    assert.deepEqual(called, ["sense", "match"]);
    assert.deepEqual(reports, {
      sense: { stage: "sense" },
      match: { stage: "match" },
    });
  });

  test("a failing stage does not stop the ones after it", async () => {
    const called: string[] = [];
    const call: CallStage = async (stage) => {
      called.push(stage);
      return stage === "sense-roads"
        ? { ok: false, status: 500, body: { error: "down" } }
        : ok();
    };
    await assert.rejects(
      runPass(["sense-roads", "drain", "match", "outcomes"], call),
      /1 of 4 stages failed.*sense-roads returned 500.*down/,
    );
    assert.deepEqual(called, ["sense-roads", "drain", "match", "outcomes"]);
  });

  test("a request that never answers is collected with the rest", async () => {
    const call: CallStage = async (stage) => {
      if (stage === "drain") throw new Error("fetch failed");
      if (stage === "match") return { ok: false, status: 503, body: null };
      return ok();
    };
    await assert.rejects(runPass(["drain", "match", "outcomes"], call), (e) => {
      const { message } = e as Error;
      assert.match(message, /drain did not answer: fetch failed/);
      assert.match(message, /match returned 503/);
      assert.doesNotMatch(message, /outcomes/);
      return true;
    });
  });
});

describe("drainingFully", () => {
  /** Drains that each take `seconds`, the first `unfinished` out of time. */
  function drains(seconds: number, unfinished: number) {
    let clock = 0;
    const called: string[] = [];
    const call = drainingFully(
      async (stage) => {
        called.push(stage);
        if (stage !== "drain") return ok();
        clock += seconds * 1000;
        const outOfTime = called.filter((s) => s === "drain").length;
        return ok({ outOfTime: outOfTime <= unfinished });
      },
      { limitMs: 590_000, now: () => clock },
    );
    return { called, call };
  }

  test("drains again while the last one ran out of time", async () => {
    const { called, call } = drains(210, 1);
    const reports = await runPass(["briefing", "drain"], call);
    assert.deepEqual(called, ["briefing", "drain", "drain"]);
    assert.deepEqual(reports.drain, { outOfTime: false });
  });

  test("one drain is enough when the queue was emptied", async () => {
    const { called, call } = drains(20, 0);
    await runPass(["briefing", "drain"], call);
    assert.deepEqual(called, ["briefing", "drain"]);
  });

  test("never starts a drain the task has no room for", async () => {
    // Two take 420 s; a third could run to 720.
    const { called, call } = drains(210, 10);
    await runPass(["drain"], call);
    assert.equal(called.length, 2);
  });
});
