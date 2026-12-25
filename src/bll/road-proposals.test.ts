import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { senseRoadNotices } from "./road-proposals.ts";

describe("senseRoadNotices", () => {
  test("reports an outage of the department's site instead of throwing", async () => {
    const report = await senseRoadNotices({
      fetch: async () => {
        throw new Error("georoad answered 503");
      },
    });
    assert.deepEqual(report, {
      fetched: 0,
      queued: 0,
      failed: 1,
      error: "georoad answered 503",
    });
  });
});
