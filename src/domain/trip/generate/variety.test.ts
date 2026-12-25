import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { categoryGroup } from "../../catalogue/categories.ts";
import { sightKind } from "../../catalogue/kinds.ts";
import type { LonLat } from "../../geo.ts";
import { estimate, moneyOf } from "../costs.ts";
import { idSequence, placeId } from "../test-fixtures.ts";
import { straightLineTravel } from "../travel.ts";
import { savings } from "./budget.ts";
import type { Constraints } from "./constraints.ts";
import { fallbackPlan } from "./fallback.ts";
import { type Composer, generate, type PlanCache } from "./pipeline.ts";
import type { Candidate, Plan, PlanStop } from "./plan.ts";
import { distinct, sameness } from "./variety.ts";

const TOWN: LonLat = [42.6996, 42.2679];
let n = 0x500;
/** A place in Kutaisi, so many hundred metres east of the centre. */
const place = (
  name: string,
  category: string,
  hundredsM: number,
  more: Partial<Candidate> = {},
): Candidate => ({
  id: placeId(n++),
  name,
  category,
  group: categoryGroup[category as keyof typeof categoryGroup],
  tier: "verified",
  lonLat: [TOWN[0] + hundredsM * 0.00121, TOWN[1]],
  openingHours: null,
  outdoor: false,
  area: "kutaisi",
  areas: ["kutaisi"],
  ...more,
});
const loved = { rating: { value: 4.8, count: 3000 } };

const c: Constraints = {
  startDate: "2026-05-12",
  days: 2,
  places: ["kutaisi"],
  start: "kutaisi",
  finish: "kutaisi",
  pace: "moderate",
  dayEnds: "20:00",
  interests: [],
  party: { adults: 2, children: 0 },
  mobility: "moderate",
  budgetEur: 700,
  ownCar: false,
  freeNights: 0,
  home: null,
  mustSee: [],
  avoid: [],
  notes: "",
};

const churches = [1, 2, 3, 4, 5].map((i) =>
  place(`Church ${i}`, "christian_place_of_worship", i),
);
const bagrati = place(
  "Bagrati Cathedral",
  "christian_place_of_worship",
  12,
  loved,
);
const fort = place("Old fort", "fort", 14, loved);
const garden = place("Botanical garden", "garden", 10, loved);
const falls = place("Waterfall", "waterfall", 20, loved);
const winery = place("Winery", "winery", 16, loved);
const hotel = place("Grand hotel", "hotel", 0, loved);
const guesthouse = place("Guesthouse", "private_lodging", 3);
const tables = [1, 2, 3, 4].map((i) => place(`Table ${i}`, "restaurant", i));
const eatery = place("Khinkali house", "casual_eatery", 2);
const town = [
  ...churches,
  bagrati,
  fort,
  garden,
  falls,
  winery,
  hotel,
  guesthouse,
  ...tables,
  eatery,
];
const byId = new Map(town.map((p) => [p.id, p]));

const stop = (
  p: Candidate,
  slot: PlanStop["slot"],
  kind: PlanStop["kind"] = "visit",
): PlanStop => ({ placeId: p.id, slot, kind, durationMin: 60 });
const day = (d: number, ...stops: PlanStop[]) => ({
  day: d,
  theme: "",
  stayId: hotel.id,
  stops,
});
const said = (
  plan: Plan,
  over: Partial<Constraints> = {},
  req: string[] = [],
) =>
  sameness(plan, town, byId, { ...c, ...over }, new Set(req)).map(
    (g) => g.message,
  );

describe("sameness", () => {
  const threeChurches: Plan = {
    days: [
      day(
        1,
        stop(bagrati, "morning"),
        stop(churches[0], "morning"),
        stop(churches[1], "afternoon"),
      ),
    ],
  };

  test("three churches in a day is one too many, and says what else there is", () => {
    const [message] = said(threeChurches);
    assert.match(message, /3 churches in one day/);
    assert.match(message, /Old fort|Botanical garden|Waterfall/);
  });

  test("a packed day may, and so may churches asked for by name", () => {
    assert.deepEqual(said(threeChurches, { pace: "packed" }), []);
    assert.deepEqual(
      said(threeChurches, {}, [bagrati.id, churches[0].id, churches[1].id]),
      [],
    );
  });

  test("with nothing else worth going to, three churches are three churches", () => {
    const village = [bagrati, ...churches];
    assert.deepEqual(sameness(threeChurches, village, byId, c, new Set()), []);
  });

  test("an interest with no visit is missing", () => {
    const plan: Plan = {
      days: [day(1, stop(bagrati, "morning"), stop(fort, "afternoon"))],
    };
    const messages = said(plan, { interests: ["heritage", "food"] });
    assert.equal(messages.length, 1);
    assert.match(messages[0], /chose food.*Winery/);
  });

  test("a town visited without anything it is known for", () => {
    const plan: Plan = { days: [day(1, stop(churches[0], "morning"))] };
    assert.match(said(plan)[0], /best known for/);
  });

  test("the same restaurant twice, while there are others", () => {
    const plan: Plan = {
      days: [
        day(1, stop(bagrati, "morning"), stop(tables[0], "evening", "meal")),
        day(2, stop(fort, "morning"), stop(tables[0], "evening", "meal")),
      ],
    };
    assert.match(said(plan)[0], /"Table 1" again/);
  });
});

describe("distinct", () => {
  test("a place entered twice is one, the better known, unless asked for", () => {
    const twin = place("Bagrati cathedral", "christian_place_of_worship", 13);
    const elsewhere = place(
      "Bagrati Cathedral",
      "christian_place_of_worship",
      90,
    );
    const all = [twin, bagrati, elsewhere];
    assert.deepEqual(distinct(all, new Set()), [bagrati, elsewhere]);
    assert.ok(distinct(all, new Set([twin.id])).includes(twin));
  });
});

const kindsOn = (plan: Plan) =>
  plan.days.map((d) =>
    d.stops
      .filter((s) => s.kind === "visit")
      .map((s) => sightKind(byId.get(s.placeId)?.category ?? "")),
  );

describe("the fallback", () => {
  test("goes to what the town is known for, not the nearest church", () => {
    const plan = fallbackPlan(c, town);
    const visits = plan.days.flatMap((d) =>
      d.stops.filter((s) => s.kind === "visit").map((s) => s.placeId),
    );
    for (const p of [bagrati, fort, garden, falls]) {
      assert.ok(visits.includes(p.id), `${p.name} is left out`);
    }
    for (const kinds of kindsOn(plan)) {
      assert.ok(kinds.filter((k) => k === "churches").length <= 2);
    }
  });

  test("goes somewhere new on a second trip", () => {
    const seen = new Set([bagrati.id]);
    const first = fallbackPlan({ ...c, days: 1 }, [
      bagrati,
      fort,
      garden,
      falls,
    ]);
    const second = fallbackPlan(
      { ...c, days: 1, pace: "relaxed" },
      [{ ...bagrati }, fort, garden, falls],
      new Set(),
      [],
      seen,
    );
    assert.ok(first.days[0].stops.some((s) => s.placeId === bagrati.id));
    assert.ok(!second.days[0].stops.some((s) => s.placeId === bagrati.id));
  });
});

const noCache: PlanCache = {
  get: async () => null,
  put: async () => {},
  drop: async () => {},
};
const down: Composer = async () => {
  throw new Error("model down");
};
const run = (
  over: Partial<Constraints>,
  more: {
    cache?: PlanCache;
    compose?: Composer;
    seen?: Set<string>;
    candidates?: Candidate[];
    asked?: ReadonlyMap<string, number>;
  } = {},
) =>
  generate(
    { ...c, ...over },
    {
      compose: down,
      cache: noCache,
      candidates: town,
      travel: straightLineTravel,
      newId: idSequence(),
      describeHours: () => "",
      ...more,
    },
  );

test("a traveller who chose food is taken to a winery", () => {
  const plan = fallbackPlan({ ...c, interests: ["food"] }, [
    winery,
    ...tables,
    hotel,
  ]);
  assert.ok(
    plan.days.some((d) => d.stops.some((s) => s.placeId === winery.id)),
  );
});

describe("the budget", () => {
  test("a bed or a table is given up for a cheaper one, a sight never is", () => {
    const plan: Plan = {
      days: [
        day(1, stop(bagrati, "morning"), stop(tables[0], "evening", "meal")),
      ],
    };
    const found = savings(plan, town, byId, 2);
    assert.equal(found[0].plan.days[0].stayId, guesthouse.id);
    assert.equal(found[1].plan.days[0].stops[1].placeId, eatery.id);
    assert.ok(
      found.every((s) => s.plan.days[0].stops[0].placeId === bagrati.id),
    );
  });

  test("a change that did not hold gives way to the next best", () => {
    const plan: Plan = {
      days: [day(1, stop(tables[0], "evening", "meal"))],
    };
    const other = place("Bakery", "casual_eatery", 3);
    const all = [...town, other];
    const places = new Map(all.map((p) => [p.id, p]));
    const table = (refused?: Set<string>) =>
      savings(plan, all, places, 2, refused).find((s) => s.key.includes(":"));
    const first = table();
    assert.ok(first);
    const second = table(new Set([first.key]));
    assert.ok(second);
    assert.deepEqual(
      new Set([first, second].map((s) => s.plan.days[0].stops[0].placeId)),
      new Set([eatery.id, other.id]),
    );
  });

  test("a dear hotel is not given up for one nobody has asked", () => {
    const next = place("Hotel next door", "hotel", 2);
    const all = [...town, next];
    const places = new Map(all.map((p) => [p.id, p]));
    const plan: Plan = { days: [day(1)] };
    const beds = (asked: [string, number][]) =>
      savings(plan, all, places, 2, new Set(), new Map(asked)).map(
        (s) => s.plan.days[0].stayId,
      );
    // Hotels usually cost 60, but that is a guess: a guesthouse is cheaper.
    assert.deepEqual(beds([[hotel.id, 90]]), [guesthouse.id]);
    // Once it has said what it asks, it is.
    assert.ok(
      savings(
        plan,
        [hotel, next],
        places,
        2,
        new Set(),
        new Map([
          [hotel.id, 90],
          [next.id, 70],
        ]),
      ).some((s) => s.plan.days[0].stayId === next.id),
    );
  });

  test("a plan is fitted to the budget by what hotels ask", async () => {
    const usual = await run({ budgetEur: 700 });
    assert.ok(usual.ok);
    const result = await run(
      { budgetEur: 700 },
      { asked: new Map([[hotel.id, 600]]) },
    );
    assert.ok(result.ok);
    assert.equal(result.cost.standing, "within");
    assert.ok(result.plan.days.every((d) => d.stayId === guesthouse.id));
  });

  test("a cheaper bed slept in on one night will do for the others", () => {
    const plan: Plan = {
      days: [day(1), { ...day(2), stayId: guesthouse.id }],
    };
    assert.deepEqual(
      savings(plan, town, byId, 2)[0].plan.days.map((d) => d.stayId),
      [guesthouse.id, guesthouse.id],
    );
  });

  test("a thin budget is planned with cheaper beds; a good one is not", async () => {
    const rich = await run({ budgetEur: 700 });
    assert.ok(rich.ok);
    assert.equal(rich.cost.standing, "within");
    assert.ok(rich.plan.days.every((d) => d.stayId === hotel.id));

    const poor = await run({ budgetEur: rich.cost.total - 20 });
    assert.ok(poor.ok);
    assert.equal(poor.cost.standing, "within");
    assert.ok(poor.plan.days.every((d) => d.stayId === guesthouse.id));
  });

  test("one no plan can meet still gets a trip, and is told what it costs", async () => {
    const result = await run({ budgetEur: 20 });
    assert.ok(result.ok);
    assert.equal(result.cost.standing, "over");
  });

  test("the trip keeps what it is priced by", async () => {
    const result = await run({ ownCar: true, freeNights: 1 });
    assert.ok(result.ok);
    assert.deepEqual(moneyOf(result.doc.trip), {
      budgetEur: 700,
      adults: 2,
      children: 0,
      ownCar: true,
      freeNights: 1,
    });
    assert.equal(
      estimate(result.doc, new Map(town.map((p) => [p.id, p.category]))).total,
      result.cost.total,
    );
  });
});

/** Two full days, the first ending the afternoon at `last`. */
const weekend =
  (last: Candidate): Composer =>
  async (input) => {
    const ref = (p: Candidate) =>
      input.candidates.find((x) => x.name === p.name)?.ref ?? "";
    const s = (
      p: Candidate,
      slot: PlanStop["slot"],
      kind: PlanStop["kind"],
    ) => ({
      ref: ref(p),
      slot,
      kind,
      durationMin: slot === "morning" ? 120 : 90,
    });
    const full = (d: number, a: Candidate, b: Candidate, x: Candidate) => ({
      day: d,
      theme: "",
      stayRef: ref(hotel),
      stops: [
        s(a, "morning", "visit"),
        s(tables[2 * d - 2], "midday", "meal"),
        s(b, "afternoon", "visit"),
        s(x, "afternoon", "visit"),
        s(tables[2 * d - 1], "evening", "meal"),
      ],
    });
    return {
      days: [full(1, bagrati, fort, last), full(2, garden, falls, winery)],
    };
  };

describe("a second trip", () => {
  test("is not the cached one again, and leaves it for others", async () => {
    const first = await run({}, { compose: weekend(churches[0]) });
    assert.ok(first.ok);
    assert.ok(first.attempts[0].ok, first.attempts[0].problems.join("; "));
    const calls: string[] = [];
    const cache: PlanCache = {
      get: async () => first.plan,
      put: async () => void calls.push("put"),
      drop: async () => void calls.push("drop"),
    };
    const seen = new Set(
      first.plan.days.flatMap((d) =>
        d.stops.filter((s) => s.kind === "visit").map((s) => s.placeId),
      ),
    );
    const again = await run({}, { cache, seen });
    assert.ok(again.ok);
    assert.notEqual(again.source, "cache");
    assert.deepEqual(calls, []);
  });
});

describe("a nearly right plan", () => {
  test("loses the stop that breaks it, not the whole plan", async () => {
    // Shut all week: no slot can hold it, whatever the model does.
    const shut = place("Shut museum", "museum", 6, {
      openingHours: {
        kind: "weekly",
        days: { mon: [], tue: [], wed: [], thu: [], fri: [], sat: [], sun: [] },
      },
    });
    const all = [...town, shut];
    const result = await run(
      {},
      {
        compose: weekend(shut),
        candidates: all,
      },
    );
    assert.ok(result.ok);
    assert.equal(result.source, "model");
    const names = Object.values(result.doc.nodes).map((x) => x.meta.title);
    assert.ok(names.includes("Bagrati Cathedral"));
    assert.ok(names.includes("Winery"));
    assert.ok(!names.includes("Shut museum"));
  });
});
