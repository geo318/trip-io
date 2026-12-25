import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { estimate } from "./costs.ts";
import type { TripDoc } from "./document.ts";
import { quotedNights, rateKey, roomsOf, staysToPrice } from "./stay-rates.ts";
import { at, nodeId, placeId } from "./test-fixtures.ts";

const HOTEL = placeId(1);
const INN = placeId(2);

const stay = (place: string | null, day: string, home = false) => ({
  kind: "stay" as const,
  placeId: place,
  lonLat: place ? null : ([44.8, 41.7] as [number, number]),
  startsAt: at(day, "20:00"),
  durationMin: 15,
  indoor: true,
  meta: { title: "x", urban: false, home },
});

/** Four nights, from the 14th to the 18th. */
const trip = (...nodes: ReturnType<typeof stay>[]): TripDoc => ({
  trip: {
    title: "t",
    startsAt: at("2026-09-14", "00:00"),
    endsAt: at("2026-09-18", "23:59"),
    party: { adults: 2, children: 0 },
    pace: "moderate",
    budget: "€900",
    prefs: {},
  },
  nodes: Object.fromEntries(nodes.map((n, i) => [nodeId(i + 1), n])),
});

describe("the stays of a trip", () => {
  test("nights in a row at one place are one stay, checked into again or not", () => {
    const doc = trip(
      stay(HOTEL, "2026-09-14"),
      stay(HOTEL, "2026-09-15"),
      stay(INN, "2026-09-16"),
      stay(HOTEL, "2026-09-17"),
    );
    assert.deepEqual(staysToPrice(doc, "2026-09-01"), [
      { placeId: HOTEL, checkIn: "2026-09-14", nights: 2 },
      { placeId: INN, checkIn: "2026-09-16", nights: 1 },
      { placeId: HOTEL, checkIn: "2026-09-17", nights: 1 },
    ]);
  });

  test("a night at home, and a stay that has begun, are not asked for", () => {
    const doc = trip(
      stay(HOTEL, "2026-09-14"),
      stay(null, "2026-09-15", true),
      stay(HOTEL, "2026-09-16"),
    );
    assert.deepEqual(staysToPrice(doc, "2026-09-15"), [
      { placeId: HOTEL, checkIn: "2026-09-16", nights: 2 },
    ]);
  });
});

describe("the party's rooms", () => {
  test("everyone has a bed, and every room an adult", () => {
    for (let adults = 1; adults <= 12; adults++) {
      for (let children = 0; children <= 12; children++) {
        const rooms = roomsOf({ adults, children });
        const sum = (of: (r: (typeof rooms)[number]) => number) =>
          rooms.reduce((n, r) => n + of(r), 0);
        assert.equal(
          sum((r) => r.adults),
          adults,
        );
        assert.equal(
          sum((r) => r.childAges.length),
          children,
        );
        assert.ok(rooms.every((r) => r.adults > 0));
      }
    }
  });

  test("another party or another length of stay is another price", () => {
    const rooms = roomsOf({ adults: 2, children: 0 });
    const keys = [
      { checkIn: "2026-09-14", nights: 1, rooms },
      { checkIn: "2026-09-14", nights: 2, rooms },
      {
        checkIn: "2026-09-14",
        nights: 1,
        rooms: roomsOf({ adults: 2, children: 1 }),
      },
    ].map((q) => rateKey("lp1", q));
    assert.equal(new Set(keys).size, 3);
  });
});

describe("an estimate with real prices", () => {
  const doc = trip(stay(HOTEL, "2026-09-14"), stay(INN, "2026-09-16"));
  const kinds = new Map([
    [HOTEL, "hotel"],
    [INN, "inn"],
  ]);

  test("a quoted stay costs what it asks, the rest what their kind does", () => {
    const quotes = [
      { placeId: HOTEL, checkIn: "2026-09-14", nights: 2, eur: 250 },
    ];
    const cost = estimate(doc, kinds, undefined, quotedNights(quotes));
    assert.equal(cost.parts.beds, 250 + 2 * 35);
    assert.deepEqual(cost.nights, { paid: 4, quoted: 2 });
  });

  test("a quote is for its own nights only", () => {
    const asked = quotedNights([
      { placeId: HOTEL, checkIn: "2026-09-14", nights: 2, eur: 250 },
    ]);
    assert.equal(asked(HOTEL, "2026-09-15"), 125);
    assert.equal(asked(HOTEL, "2026-09-16"), undefined);
    assert.equal(asked(HOTEL, "2026-09-13"), undefined);
    assert.equal(asked(INN, "2026-09-14"), undefined);
  });
});
