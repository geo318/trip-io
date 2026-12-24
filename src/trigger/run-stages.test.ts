import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { type CallStage, runPass } from "./run-stages.ts";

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
