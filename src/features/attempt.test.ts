import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { attempt } from "./attempt.ts";

describe("attempt", () => {
  test("passes an answer through, a refusal included", async () => {
    const refused = { ok: false, status: 409 };
    assert.equal(await attempt(async () => refused), refused);
  });

  test("a request that never got an answer is null, not a rejection", async () => {
    const offline = async () => {
      throw new TypeError("Failed to fetch");
    };
    assert.equal(await attempt(offline), null);
  });

  test("a request that throws before it is sent is null too", async () => {
    const broken = (): Promise<never> => {
      throw new RangeError("Invalid time value");
    };
    assert.equal(await attempt(broken), null);
  });
});
