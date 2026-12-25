import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { Estimate } from "../domain/trip/costs.ts";
import { budgetView } from "./budget-model.ts";

const of = (over: Partial<Estimate>): Estimate => ({
  total: 640,
  least: 400,
  parts: { beds: 300, food: 230, transport: 80, tickets: 30 },
  nights: { paid: 5, quoted: 0 },
  ride: null,
  budgetEur: 700,
  standing: "within",
  ...over,
});

describe("budgetView", () => {
  test("inside the budget says what is left", () => {
    const view = budgetView(of({}));
    assert.equal(view.figure, "€640 / 700");
    assert.match(view.note, /€60 spare/);
    assert.equal(view.tone, "ok");
  });

  test("over it says by how much, and what it could come down to", () => {
    const view = budgetView(of({ budgetEur: 500, standing: "tight" }));
    assert.match(view.note, /€140 over.*€400/);
    assert.equal(view.used, 1);
    assert.equal(
      budgetView(of({ budgetEur: 300, standing: "over" })).tone,
      "alert",
    );
  });

  test("no budget is an estimate and no bar", () => {
    const view = budgetView(of({ budgetEur: null, standing: "unset" }));
    assert.equal(view.figure, "≈ €640");
    assert.equal(view.used, null);
  });

  test("a stay's own price is listed, and what is still a guess is said", () => {
    const e = of({ nights: { paid: 5, quoted: 2 } });
    const view = budgetView(e, [{ name: "Fabrika", nights: 2, eur: 140.4 }]);
    assert.deepEqual(view.stays, [
      { label: "Fabrika, 2 nights", value: "€140" },
    ]);
    assert.match(view.parts[0].detail ?? "", /^2 of 5 nights/);
    assert.match(view.basis, /found online for your dates/);
    assert.match(budgetView(of({})).basis, /not quotes/);
  });

  test("a stay that can be booked says where that happens and who earns", () => {
    const e = of({ nights: { paid: 5, quoted: 2 } });
    const stay = { name: "Fabrika", nights: 2, eur: 140 };
    const view = budgetView(e, [{ ...stay, bookUrl: "https://book.test/1" }]);
    assert.equal(view.stays[0].bookUrl, "https://book.test/1");
    assert.match(view.basis, /commission/);
    assert.doesNotMatch(budgetView(e, [stay]).basis, /commission/);
  });

  test("a test account's prices are never passed off as real", () => {
    const e = of({ nights: { paid: 5, quoted: 2 } });
    const view = budgetView(e, [
      { name: "Fabrika", nights: 2, eur: 140, test: true },
    ]);
    assert.match(view.basis, /test prices, not real/);
  });
});
