import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { answerRefusal } from "./intervention-answer.ts";

describe("answerRefusal", () => {
  test("the server's own message first, then the known reasons", () => {
    assert.equal(
      answerRefusal({ error: "no-longer-applies", messages: ["It overlaps."] }),
      "It overlaps.",
    );
    assert.equal(
      answerRefusal({ error: "already-answered" }),
      "This was already answered on another device.",
    );
  });

  test("a body that is missing or unknown still says something", () => {
    for (const body of [null, {}, { error: "teapot" }]) {
      assert.equal(
        answerRefusal(body),
        "That didn’t go through. Try again in a moment.",
      );
    }
  });
});
