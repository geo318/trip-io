import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { turns, within } from "../mobile/src/turns.ts";

// How the Expo app keeps push work in order, and gives up waiting on it
// (mobile/src/turns.ts).

describe("work in turn", () => {
  test("each piece starts after the one before it has ended", async () => {
    const inTurn = turns();
    const log: string[] = [];
    const work = (name: string) => async () => {
      log.push(`${name} starts`);
      await new Promise((r) => setTimeout(r, 5));
      log.push(`${name} ends`);
      return name;
    };
    assert.deepEqual(
      await Promise.all([inTurn(work("register")), inTurn(work("release"))]),
      ["register", "release"],
    );
    assert.deepEqual(log, [
      "register starts",
      "register ends",
      "release starts",
      "release ends",
    ]);
  });

  test("a failure reaches its own caller and does not stop the line", async () => {
    const inTurn = turns();
    const failed = inTurn(() => Promise.reject(new Error("offline")));
    const next = inTurn(async () => "released");
    await assert.rejects(failed, /offline/);
    assert.equal(await next, "released");
  });
});

describe("waiting only so long", () => {
  test("passes on what arrives in time, and what fails", async () => {
    assert.equal(await within(1000, Promise.resolve("on")), "on");
    await assert.rejects(within(1000, Promise.reject(new Error("401"))), /401/);
  });

  test("gives up on work that hangs", async () => {
    await assert.rejects(within(5, new Promise(() => undefined)), /5 ms/);
  });
});
