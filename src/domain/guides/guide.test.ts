import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { type Guide, guideProblems } from "./guide.ts";

const passage = { text: "x", refs: ["a"] };
const guide = {
  days: [{ sleep: "Mestia", refs: ["a"] }, { refs: ["a"] }],
  season: { best: [6, 7], closed: [1], ...passage },
  transport: [passage],
  costs: [],
  tips: [passage],
  questions: [passage],
  sources: [{ id: "a", title: "A", url: "https://a.example" }],
} as unknown as Guide;

describe("guideProblems", () => {
  test("a guide whose passages and sources agree has none", () => {
    assert.deepEqual(guideProblems(guide), []);
  });

  test("a passage resting on a source that is not listed", () => {
    const tips = [{ text: "x", refs: ["b"] }];
    assert.deepEqual(guideProblems({ ...guide, tips }), [
      "no source is called b",
    ]);
  });

  test("a source that nothing rests on, and one listed twice", () => {
    const [a] = guide.sources;
    assert.deepEqual(
      guideProblems({ ...guide, sources: [a, a, { ...a, id: "c" }] }),
      ["two sources are called a", "nothing rests on the source c"],
    );
  });

  test("a month cannot be both best and closed", () => {
    const season = { ...guide.season, closed: [7] };
    assert.deepEqual(guideProblems({ ...guide, season }), [
      "month 7 is both best and closed",
    ]);
  });

  test("only the last day may end without a bed", () => {
    const days = [guide.days[1], guide.days[1]];
    assert.deepEqual(guideProblems({ ...guide, days }), ["day 1 has no bed"]);
  });
});
