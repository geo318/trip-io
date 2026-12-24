import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { addStep, type TripRef } from "./explore-model.ts";

const today = "2026-09-16";
const trip = (id: string, endsAt: string): TripRef => ({
  id,
  title: id,
  startsAt: "2026-09-01T06:00:00Z",
  endsAt,
});
const past = trip("past", "2026-09-10T18:00:00Z");
const now = trip("now", "2026-09-16T18:00:00Z");
const next = trip("next", "2026-10-02T18:00:00Z");

describe("adding a place to a trip", () => {
  test("only someone known to be signed out is sent to sign in", () => {
    assert.deepEqual(addStep({ status: "signed-out" }, today), {
      go: "sign-in",
    });
    assert.deepEqual(addStep({ status: "loading" }, today), { go: "ask" });
    assert.deepEqual(addStep({ status: "failed" }, today), { go: "ask" });
  });

  test("with no trip left to add to, it plans one", () => {
    for (const trips of [[], [past]]) {
      assert.deepEqual(addStep({ status: "ready", trips }, today), {
        go: "new",
      });
    }
  });

  test("one current trip is the answer; more than one is a choice", () => {
    assert.deepEqual(addStep({ status: "ready", trips: [past, now] }, today), {
      go: "trip",
      trip: now,
    });
    assert.deepEqual(
      addStep({ status: "ready", trips: [past, now, next] }, today),
      { go: "choose", trips: [now, next] },
    );
  });
});
