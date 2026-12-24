import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { estimate, type Money, moneyOf } from "./costs.ts";
import type { TripDoc, TripNode } from "./document.ts";
import { at, nodeId, placeId } from "./test-fixtures.ts";

const HOTEL = placeId(1);
const GUESTHOUSE = placeId(2);
const TABLE = placeId(3);
const MUSEUM = placeId(4);
const CHURCH = placeId(5);
const categories = new Map([
  [HOTEL, "hotel"],
  [GUESTHOUSE, "private_lodging"],
  [TABLE, "restaurant"],
  [MUSEUM, "museum"],
  [CHURCH, "christian_place_of_worship"],
]);

const node = (
  kind: TripNode["kind"],
  place: string | null,
  startsAt: string,
  durationMin = 60,
  meta: Partial<TripNode["meta"]> = {},
): TripNode => ({
  kind,
  placeId: place,
  lonLat: place ? null : [44.8, 41.7],
  startsAt,
  durationMin,
  indoor: true,
  meta: { title: "x", urban: false, ...meta },
});

/** Three days and two nights, in a hotel unless told otherwise. */
const trip = (nodes: TripNode[], budget = "€700"): TripDoc => ({
  trip: {
    title: "t",
    startsAt: at("2026-09-14", "00:00"),
    endsAt: at("2026-09-16", "23:59"),
    party: { adults: 2, children: 0 },
    pace: "moderate",
    budget,
    prefs: {},
  },
  nodes: Object.fromEntries(nodes.map((n, i) => [nodeId(i + 1), n])),
});
const money = (over: Partial<Money> = {}): Money => ({
  budgetEur: 700,
  adults: 2,
  children: 0,
  ownCar: false,
  freeNights: 0,
  ...over,
});
const checkIn = (place = HOTEL, day = "2026-09-14") =>
  node("stay", place, at(day, "20:00"), 15);
const cost = (nodes: TripNode[], over: Partial<Money> = {}) =>
  estimate(trip(nodes), categories, money(over));

describe("estimate", () => {
  test("one check-in is every night until the trip ends, a room for two", () => {
    assert.equal(cost([checkIn()]).parts.beds, 2 * 60);
    assert.equal(cost([checkIn()], { adults: 3 }).parts.beds, 2 * 2 * 60);
  });

  test("moving on changes the price from that night", () => {
    const { parts } = cost([checkIn(), checkIn(GUESTHOUSE, "2026-09-15")]);
    assert.equal(parts.beds, 60 + 35);
  });

  test("a night at home costs nothing, and is not a free night twice", () => {
    const home = node("stay", null, at("2026-09-14", "20:00"), 15, {
      home: true,
    });
    const nights = [home, checkIn(HOTEL, "2026-09-15")];
    assert.equal(cost(nights).parts.beds, 60);
    assert.equal(cost(nights, { freeNights: 1 }).parts.beds, 60);
    assert.equal(cost(nights, { freeNights: 2 }).parts.beds, 0);
  });

  test("churches are free, museums are not, and a child pays less", () => {
    const visits = [
      node("visit", CHURCH, at("2026-09-14", "10:00")),
      node("visit", MUSEUM, at("2026-09-14", "12:00")),
    ];
    assert.equal(cost(visits).parts.tickets, 14);
    assert.equal(cost(visits, { children: 1 }).parts.tickets, 18);
  });

  test("lunch costs less than dinner, and unplanned meals are still eaten", () => {
    const none = cost([]).parts.food;
    assert.equal(none, 3 * 3 * 4 * 2);
    const dinner = cost([node("meal", TABLE, at("2026-09-14", "19:00"))]);
    const lunch = cost([node("meal", TABLE, at("2026-09-14", "13:00"))]);
    assert.ok(dinner.parts.food > lunch.parts.food);
    assert.ok(lunch.parts.food > none);
  });

  test("a driver when the budget holds one, a seat when it does not", () => {
    const drive = [node("transfer", null, at("2026-09-14", "09:00"), 180)];
    const rich = cost(drive);
    const poor = cost(drive, { budgetEur: 100 });
    assert.equal(rich.ride, "driver");
    assert.equal(poor.ride, "seats");
    assert.ok(poor.parts.transport < rich.parts.transport);
    assert.equal(cost(drive, { ownCar: true }).ride, "own-car");
    assert.equal(cost([]).ride, null);
  });

  test("the parts add up to the total", () => {
    const e = cost([checkIn(), node("meal", TABLE, at("2026-09-14", "13:00"))]);
    assert.equal(
      Object.values(e.parts).reduce((a, b) => a + b, 0),
      e.total,
    );
  });

  test("where it stands against the budget", () => {
    const { total, least } = cost([checkIn()]);
    assert.ok(least < total);
    const at_ = (budgetEur: number | null) =>
      cost([checkIn()], { budgetEur }).standing;
    assert.equal(at_(total), "within");
    assert.equal(at_(total - 1), "tight");
    assert.equal(at_(least - 1), "over");
    assert.equal(at_(null), "unset");
  });
});

describe("moneyOf", () => {
  test("a trip made before the money was held has only its words", () => {
    assert.deepEqual(moneyOf(trip([]).trip), money());
    assert.equal(moneyOf(trip([], "").trip).budgetEur, null);
    assert.equal(moneyOf(trip([], "€0").trip).budgetEur, null);
    assert.equal(moneyOf(trip([], "€1,400").trip).budgetEur, 1400);
  });

  test("the car and the free nights come from the request", () => {
    const { trip: header } = trip([]);
    header.prefs = { money: { budgetEur: 1, ownCar: true, freeNights: 2 } };
    assert.deepEqual(moneyOf(header), money({ ownCar: true, freeNights: 2 }));
  });
});
