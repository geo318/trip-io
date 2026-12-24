import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  dealHighlights,
  type Highlight,
  highlightCategories,
  highlightCount,
  interestOf,
  nextHighlight,
  rankHighlights,
} from "./highlights.ts";
import type { Sketch, SketchDay } from "./sketch.ts";

let n = 0;
const id = () =>
  `50000000-0000-4000-8000-${(++n).toString(16).padStart(12, "0")}`;
const card = (
  name: string,
  interest: Highlight["interest"],
  score: number,
): Highlight => ({
  id: id(),
  name,
  category: interest === "heritage" ? "castle" : "park",
  place: "tbilisi",
  interest,
  score,
});

describe("what the cards are of", () => {
  test("only the interests chosen", () => {
    const categories = highlightCategories(["heritage"]);
    assert.ok(categories.includes("christian_place_of_worship"));
    assert.ok(!categories.includes("museum"));
  });

  test("every interest when none was chosen", () => {
    assert.ok(highlightCategories([]).includes("museum"));
    assert.equal(interestOf("museum", []), "culture");
    assert.equal(interestOf("museum", ["heritage"]), null);
  });
});

describe("highlightCount", () => {
  const day = (place: string, minutes = 0): SketchDay => ({
    day: 1,
    date: "2026-12-12",
    place,
    drives: minutes ? [{ from: "tbilisi", to: place, minutes, km: 0 }] : [],
    starts: "09:00",
    ends: "20:00",
  });
  const sketch = (days: SketchDay[]): Sketch => ({
    days,
    driveMinutes: 0,
    people: 2,
    perPersonDay: 50,
  });

  test("two a day, one on a day mostly on the road", () => {
    const s = sketch([day("kazbegi", 300), day("kazbegi")]);
    assert.equal(highlightCount(s, "kazbegi"), 3);
  });

  test("at least one, at most six", () => {
    const week = sketch(Array.from({ length: 7 }, () => day("tbilisi")));
    assert.equal(highlightCount(week, "tbilisi"), 6);
    assert.equal(highlightCount(sketch([]), "tbilisi"), 1);
  });
});

test("rankHighlights: best known first, nothing of what they did not choose", () => {
  const base = { place: "tbilisi" as const, tours: 0, curated: false };
  const ranked = rankHighlights(
    [
      {
        ...base,
        id: id(),
        name: "Small church",
        category: "christian_place_of_worship",
        listedBy: 0,
      },
      { ...base, id: id(), name: "Narikala", category: "fort", listedBy: 3 },
      { ...base, id: id(), name: "narikala", category: "fort", listedBy: 0 },
      {
        ...base,
        id: id(),
        name: "National Museum",
        category: "museum",
        listedBy: 3,
      },
    ],
    ["heritage"],
  );
  assert.deepEqual(
    ranked.map((h) => [h.name, h.interest]),
    [
      ["Narikala", "heritage"],
      ["Small church", "heritage"],
    ],
  );
});

describe("dealing and shuffling", () => {
  const pool = [
    card("Narikala", "heritage", 9),
    card("Sameba", "heritage", 8),
    card("Sioni", "heritage", 7),
    card("Botanical Garden", "nature", 5),
    card("Turtle Lake", "nature", 2),
  ];

  test("deals from each interest in turn", () => {
    assert.deepEqual(
      dealHighlights(pool, 3).map((h) => h.name),
      ["Narikala", "Botanical Garden", "Sameba"],
    );
  });

  test("within an interest, another kind of sight before the same again", () => {
    const named = (name: string, category: string, score: number) => ({
      ...card(name, "heritage", score),
      category,
    });
    const churches = [9, 8, 7].map((s) =>
      named(`Church ${s}`, "christian_place_of_worship", s),
    );
    const fort = named("Narikala", "fort", 6);
    const statue = named("A statue", "sculpture_statue", 0.5);
    assert.deepEqual(
      dealHighlights([...churches, fort, statue], 3).map((h) => h.name),
      ["Church 9", "Narikala", "Church 8"],
    );
  });

  test("a pool smaller than the count deals what it has", () => {
    assert.equal(dealHighlights(pool.slice(0, 2), 4).length, 2);
  });

  test("a shuffle deals the next of the same interest", () => {
    const taken = new Set([pool[0].id, pool[3].id]);
    assert.equal(nextHighlight(pool, taken, "nature")?.name, "Turtle Lake");
    assert.equal(nextHighlight(pool, taken, "heritage")?.name, "Sameba");
  });

  test("then any, then none", () => {
    const allButOne = new Set(pool.slice(0, 4).map((h) => h.id));
    assert.equal(
      nextHighlight(pool, allButOne, "heritage")?.name,
      "Turtle Lake",
    );
    assert.equal(
      nextHighlight(pool, new Set(pool.map((h) => h.id)), "heritage"),
      null,
    );
  });
});
