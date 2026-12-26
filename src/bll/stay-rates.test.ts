import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { ExternalRow } from "../dal/place-external.ts";
import type { TripDoc } from "../domain/trip/document.ts";
import type { Candidate } from "../domain/trip/generate/plan.ts";
import type { StayQuery, StayRates } from "../domain/trip/stay-rates.ts";
import { at, nodeId, placeId } from "../domain/trip/test-fixtures.ts";
import { nightlyPrices, type StayRateDeps, stayQuotes } from "./stay-rates.ts";

// MOCKED: the provider, the store, the database and the counters.

const NOW = new Date("2026-09-01T08:00:00Z");
const bed = (n: number, name: string, category = "hotel") => ({
  id: placeId(n),
  name,
  nameKa: null,
  category,
  lonLat: [44.8 + n * 0.01, 41.7] as [number, number],
});
const fabrika = bed(1, "Fabrika");
const village = bed(2, "Nino's rooms", "private_lodging");
const places = new Map([fabrika, village].map((b) => [b.id, b]));

const doc: TripDoc = {
  trip: {
    title: "t",
    startsAt: at("2026-09-14", "00:00"),
    endsAt: at("2026-09-17", "23:59"),
    party: { adults: 2, children: 0 },
    pace: "moderate",
    budget: "€700",
    prefs: {},
  },
  nodes: Object.fromEntries(
    [
      [fabrika.id, "2026-09-14"],
      [village.id, "2026-09-16"],
    ].map(([id, day], i) => [
      nodeId(i + 1),
      {
        kind: "stay",
        placeId: id,
        lonLat: null,
        startsAt: at(day, "20:00"),
        durationMin: 15,
        indoor: true,
        meta: { title: "x", urban: false },
      },
    ]),
  ),
};

function world(
  over: Partial<StayRates> = {},
  more: Partial<StayRateDeps> = {},
) {
  const calls: string[] = [];
  const asked: StayQuery[] = [];
  const rows = new Map<string, ExternalRow>();
  const kept = new Map<string, number | null>();
  const provider: StayRates = {
    provider: "p",
    configured: true,
    test: false,
    perCall: 100,
    near: async () => {
      calls.push("near");
      return {
        ok: true,
        complete: true,
        hotels: [{ id: "lp1", names: ["Fabrika"], lonLat: fabrika.lonLat }],
      };
    },
    rates: async (ids, stay) => {
      calls.push("rates");
      asked.push(stay);
      return {
        ok: true,
        totals: new Map(ids.map((id) => [id, 90 * stay.nights])),
      };
    },
    bookingUrl: () => null,
    ...over,
  };
  const used = new Map<string, number>();
  const deps: StayRateDeps = {
    provider,
    ttlSeconds: 60,
    perDay: 100,
    find: async (ids) => new Map([...rows].filter(([id]) => ids.includes(id))),
    save: async (id, _provider, answer) => {
      rows.set(
        id,
        answer.status === "matched"
          ? { status: "matched", externalId: answer.externalId, checkedAt: NOW }
          : { status: "none", externalId: null, checkedAt: NOW },
      );
    },
    kept: {
      get: async (keys) =>
        new Map(
          keys.flatMap((k) => (kept.has(k) ? [[k, kept.get(k) ?? null]] : [])),
        ),
      set: async (prices) => {
        for (const [k, v] of prices) kept.set(k, v);
      },
    },
    count: async (key) => {
      used.set(key, (used.get(key) ?? 0) + 1);
      return used.get(key) ?? 0;
    },
    now: () => NOW,
    ...more,
  };
  return { deps, calls, asked, rows };
}

describe("what a trip's stays cost", () => {
  test("a listed stay is priced on its own dates; the other is left to its kind", async () => {
    const w = world();
    assert.deepEqual(await stayQuotes(doc, places, "u", w.deps), [
      { placeId: fabrika.id, checkIn: "2026-09-14", nights: 2, eur: 180 },
    ]);
    // One listing answered for both, and who was not in it is remembered.
    assert.deepEqual(w.calls, ["near", "rates"]);
    assert.equal(w.rows.get(village.id)?.status, "none");
  });

  test("looked at again, nothing is asked", async () => {
    const w = world();
    const first = await stayQuotes(doc, places, "u", w.deps);
    assert.deepEqual(await stayQuotes(doc, places, "u", w.deps), first);
    assert.equal(w.calls.length, 2);
  });

  test("a full hotel has no price, and is not asked again either", async () => {
    let asked = 0;
    const w = world({
      rates: async () => {
        asked++;
        return { ok: true, totals: new Map() };
      },
    });
    assert.deepEqual(await stayQuotes(doc, places, "u", w.deps), []);
    await stayQuotes(doc, places, "u", w.deps);
    assert.equal(asked, 1);
  });

  test("a failure is no price, is not kept, and never reaches the page", async () => {
    let up = false;
    const w = world({
      rates: async (ids) => {
        if (!up) return { ok: false, reason: "timeout" };
        return { ok: true, totals: new Map(ids.map((id) => [id, 100])) };
      },
    });
    assert.deepEqual(await stayQuotes(doc, places, "u", w.deps), []);
    up = true;
    assert.equal((await stayQuotes(doc, places, "u", w.deps)).length, 1);
    const broken = world({}, { find: () => Promise.reject(new Error("db")) });
    assert.deepEqual(await stayQuotes(doc, places, "u", broken.deps), []);
  });

  test("past the day's ceiling nothing is asked", async () => {
    const w = world({}, { perDay: 0 });
    assert.deepEqual(await stayQuotes(doc, places, "u", w.deps), []);
    assert.deepEqual(w.calls, []);
  });

  test("a listing cut short does not say a place is not there", async () => {
    const w = world({
      near: async () => ({ ok: true, complete: false, hotels: [] }),
    });
    await stayQuotes(doc, places, "u", w.deps);
    assert.equal(w.rows.size, 0);
  });

  test("a price can be booked for the dates and rooms it was asked for", async () => {
    const seen: [string, StayQuery][] = [];
    const { deps } = world({
      bookingUrl: (id, stay) => {
        seen.push([id, stay]);
        return `https://book.test/${id}`;
      },
    });
    const [quote] = await stayQuotes(doc, places, null, deps);
    assert.equal(quote.bookUrl, "https://book.test/lp1");
    assert.deepEqual(seen, [
      [
        "lp1",
        {
          checkIn: "2026-09-14",
          nights: quote.nights,
          rooms: [{ adults: 2, childAges: [] }],
        },
      ],
    ]);
  });

  test("a test account's price says so", async () => {
    const w = world({ test: true });
    const [quote] = await stayQuotes(doc, places, "u", w.deps);
    assert.equal(quote.test, true);
  });
});

describe("what beds cost, to plan by", () => {
  const candidates = [fabrika, village].map(
    (b): Candidate => ({
      ...b,
      group: "lodging",
      tier: "verified",
      openingHours: null,
      outdoor: false,
      area: "tbilisi",
      areas: ["tbilisi"],
    }),
  );
  const c = {
    startDate: "2026-09-14",
    days: 3,
    party: { adults: 4, children: 0 },
  };

  test("one night, for the whole party, at every place that is sold", async () => {
    const w = world();
    assert.deepEqual(
      [...(await nightlyPrices(candidates, c, "u", w.deps))],
      [[fabrika.id, 90]],
    );
    assert.equal(w.asked[0].nights, 1);
    assert.equal(w.asked[0].rooms.length, 2);
  });

  test("every call is counted: the ceiling stops the second of two", async () => {
    const w = world(
      {
        perCall: 1,
        near: async () => ({
          ok: true,
          complete: true,
          hotels: [fabrika, village].map((b) => ({
            id: `lp-${b.name}`,
            names: [b.name],
            lonLat: b.lonLat,
          })),
        }),
      },
      // The listing, and one of the two hotels.
      { perDay: 2 },
    );
    assert.equal((await nightlyPrices(candidates, c, "u", w.deps)).size, 1);
    assert.deepEqual(w.calls, ["rates"]);
  });

  test("a test account's prices plan nobody's trip", async () => {
    const w = world({ test: true });
    assert.equal((await nightlyPrices(candidates, c, "u", w.deps)).size, 0);
    assert.deepEqual(w.calls, []);
  });

  test("a day trip sleeps nowhere, and the past is not for sale", async () => {
    const w = world();
    await nightlyPrices(candidates, { ...c, days: 1 }, "u", w.deps);
    await nightlyPrices(
      candidates,
      { ...c, startDate: "2026-08-01" },
      "u",
      w.deps,
    );
    assert.deepEqual(w.calls, []);
  });
});
