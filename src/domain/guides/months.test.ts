import assert from "node:assert/strict";
import { test } from "node:test";
import { monthsInWords } from "./months.ts";

test("months are said the way a sentence would", () => {
  assert.equal(monthsInWords([5, 6, 7, 8, 9, 10]), "May to October");
  assert.equal(monthsInWords([6, 9, 10]), "June, September and October");
  assert.equal(
    monthsInWords([4, 5, 6, 9, 10]),
    "April to June, September and October",
  );
  assert.equal(monthsInWords([7]), "July");
  assert.equal(monthsInWords([]), "");
});

test("a run over the new year is one run", () => {
  assert.equal(monthsInWords([11, 12, 1, 2, 3, 4, 5]), "November to May");
  assert.equal(monthsInWords([12, 1]), "December and January");
});

test("every month is all year", () => {
  assert.equal(
    monthsInWords([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]),
    "all year",
  );
});
