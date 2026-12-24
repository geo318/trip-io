import assert from "node:assert/strict";
import { test } from "node:test";
import { plural } from "./plural.ts";

test("a count and its noun agree", () => {
  assert.equal(plural(1, "day"), "1 day");
  assert.equal(plural(0, "day"), "0 days");
  assert.equal(plural(2, "person", "people"), "2 people");
});
