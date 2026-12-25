import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { arrival } from "./planner-arrival.ts";

const page = {
  prompt: undefined,
  asked: null,
  first: false,
  kept: false,
  stored: false,
};

describe("arrival", () => {
  test("the first arrival restores, unless the address brings a sentence", () => {
    assert.equal(arrival({ ...page, first: true }), "restore");
    assert.equal(arrival({ ...page, first: true, prompt: "Svaneti" }), "ask");
  });

  test("a new sentence starts over, whatever was on the page", () => {
    const mid = { ...page, kept: true, stored: true };
    assert.equal(arrival({ ...mid, prompt: "Svaneti" }), "ask");
    assert.equal(
      arrival({ ...mid, prompt: "Svaneti", asked: "Tusheti" }),
      "ask",
    );
  });

  test("one sentence is sent once while the address still has it", () => {
    assert.equal(
      arrival({ ...page, prompt: "Svaneti", asked: "Svaneti" }),
      "stay",
    );
  });

  test("a finished build clears the page; an unfinished talk stays", () => {
    assert.equal(arrival({ ...page, kept: true, stored: false }), "clear");
    assert.equal(arrival({ ...page, kept: true, stored: true }), "stay");
  });

  test("a conversation never stored is not mistaken for a finished one", () => {
    // The first reply is still on its way, or the browser has no storage.
    assert.equal(arrival({ ...page, kept: false, stored: false }), "stay");
  });
});
