import { destination, destinationName } from "../../catalogue/destinations.ts";
import type { LonLat } from "../../geo.ts";
import { plural } from "../../plural.ts";
import {
  type Estimate,
  estimate,
  mealPrice,
  roomPrice,
  roomsFor,
  ticketPrice,
} from "../costs.ts";
import { dayKey, type TripDoc, type TripHeader } from "../document.ts";
import { CIVIL, sunWindow } from "../sun.ts";
import type { TravelEstimator } from "../travel.ts";
import {
  IMPLICIT_LEG_MAX_MIN,
  type Violation,
  validateDoc,
} from "../validate.ts";
import { misplaced, museumHeavy, repeated } from "./balance.ts";
import { savings } from "./budget.ts";
import { cacheKey } from "./cache-key.ts";
import {
  type Constraints,
  type MustSee,
  sightsOnRoute,
} from "./constraints.ts";
import { fallbackPlan } from "./fallback.ts";
import { idleGaps } from "./idle.ts";
import {
  bareAreas,
  MEAL_CATEGORIES,
  offInterestVisits,
  withinInterests,
} from "./interests.ts";
import {
  type Candidate,
  type Plan,
  type RefPlan,
  resolveRefs,
} from "./plan.ts";
import { restedMinutes } from "./rests.ts";
import { addDays, DAY_START, HOME_BY_MIN, schedule } from "./schedule.ts";
import { distinct, sameness } from "./variety.ts";

// constraints → cache? → candidates → compose → resolve refs → schedule → validate
//                          ↑ retry once, with the rejection as feedback ↓
//                                   fallback plan → schedule → validate
//                                   nothing validates → insufficient coverage
//
// Never returns an unvalidated plan. The model and the cache are injected: the
// provider lives only in compose.ts, and every branch here is testable with fakes.

export type CandidateRef = {
  ref: string;
  name: string;
  category: string;
  group: Candidate["group"];
  lonLat: LonLat;
  outdoor: boolean;
  area: Candidate["area"];
  /** Every place on the route it lies in. */
  areas: Candidate["areas"];
  /** What travellers give it, when enough of them have. */
  rating?: Candidate["rating"];
  /** The traveller asked for it by name: every plan visits it. */
  mustSee?: true;
  /** Guide sites that list it, and guide tours that stop there. */
  guides?: Candidate["guides"];
  /** The traveller has been, on another of their trips. */
  seen?: true;
  /**
   * A usual price in euros: a room for a night, dinner for an adult, a ticket.
   * Absent when it is free.
   */
  eur?: number;
  /** Human-readable, e.g. "mon–sat 10:00–18:00; sun closed", or "unknown". */
  hours: string;
};

export type ComposeInput = {
  constraints: Constraints;
  candidates: CandidateRef[];
  days: {
    day: number;
    date: string;
    weekday: string;
    dawn: string;
    dusk: string;
    /** "HH:MM": when the drive from where the trip starts gets there. */
    arrives?: string;
    /** "HH:MM": when the drive to where the trip finishes has to set off. */
    leavesBy?: string;
  }[];
};

export type ComposeFeedback = {
  previous: RefPlan;
  /** Refs that weren't in the candidate list. */
  invented: string[];
  /** Everything the scheduler and validator objected to, in words. */
  problems: string[];
};

export type Composer = (
  input: ComposeInput,
  feedback?: ComposeFeedback,
) => Promise<RefPlan>;

export type PlanCache = {
  get(key: string): Promise<Plan | null>;
  put(key: string, plan: Plan): Promise<void>;
  drop(key: string): Promise<void>;
};

export type Source = "cache" | "model" | "retry" | "template";

export type Attempt = {
  source: Source;
  ok: boolean;
  invented: string[];
  problems: string[];
  error?: string;
  ms: number;
};

export type GenerateDeps = {
  compose: Composer;
  cache: PlanCache;
  /** Places in the requested destinations (candidates.ts). */
  candidates: Candidate[];
  travel: TravelEstimator;
  newId: () => string;
  describeHours: (c: Candidate) => string;
  /** Fuel stations along the trip's long drives, where they rest (rests.ts). Never planned from. */
  stations?: Candidate[];
  /** Places the traveller visits on their other trips: a new trip goes somewhere new where it can. */
  seen?: ReadonlySet<string>;
  /**
   * What a night costs the whole party at the places that said, about when the
   * trip is (stay-rates.ts). The others are at their kind's usual price.
   */
  asked?: ReadonlyMap<string, number>;
};

export type GenerateResult =
  | {
      ok: true;
      source: Source;
      doc: TripDoc;
      plan: Plan;
      /** Warnings only (pace, unknown hours); errors never get this far. */
      warnings: Violation[];
      /** What the trip is likely to cost, against its budget. */
      cost: Estimate;
      attempts: Attempt[];
    }
  | {
      ok: false;
      reason: "insufficient-coverage";
      attempts: Attempt[];
      /** Places on the route with nothing in the catalogue to visit. */
      uncovered: string[];
    };

const MAX_FALLBACK_ROUNDS = 12;
/** Stops a nearly right plan may lose to become a right one. */
const MAX_REPAIR_ROUNDS = 6;
/** A plan that lost more than this share of its visits is not the plan that was made. */
const MOST_OF_IT = 0.6;
/** Beds and tables a plan may change to come inside its budget. */
const MAX_BUDGET_TRIES = 24;
/** With this much of it seen already, a plan from the cache is last year's trip. */
const MOSTLY_SEEN = 0.5;

/** On the road this long, rests included, a day has done its seeing from the car. */
export const TRAVEL_DAY_MIN = 6 * 60;

/**
 * What a plan leaves out of the places it was asked to visit. Every one is
 * visited: a plan that quietly skips one is a different trip, and is rejected
 * like any other broken plan. Where the trip starts and finishes is not a
 * place to visit, so no day needs a stop there.
 */
export function routeProblems(
  plan: Plan,
  visits: readonly string[],
  places: ReadonlyMap<string, Candidate>,
): string[] {
  return [...new Set(visits)]
    .filter(
      (slug) =>
        !plan.days.some((d) =>
          d.stops.some((s) => places.get(s.placeId)?.areas.includes(slug)),
        ),
    )
    .map(
      (slug) =>
        `${destinationName(slug)} is on the route but no day has a stop there`,
    );
}

/**
 * The sights the traveller asked for by name that a plan leaves out. Only
 * those among the candidates count: one the catalogue no longer holds, or
 * holds at a tier a plan may not use, is not something any plan could visit.
 */
export function mustSeeProblems(
  plan: Plan,
  sights: readonly MustSee[],
  places: ReadonlyMap<string, Candidate>,
): string[] {
  const visited = new Set(
    plan.days.flatMap((d) => d.stops.map((s) => s.placeId)),
  );
  return sights
    .filter((s) => places.has(s.id) && !visited.has(s.id))
    .map((s) => `${s.name} is a must-see but no day visits it`);
}

/**
 * Where a trip starts or finishes, as the scheduler drives from or to it: the
 * traveller's home when it is in that place, so a trip from Chokhatauri that
 * starts at the house in Amaghleba is driven from Amaghleba and not from the
 * town's centre; otherwise the place's own point.
 */
export const endpointOf = (
  c: Pick<Constraints, "home">,
  slug: string,
): { lonLat: LonLat; name: string } | null => {
  if (c.home && c.home.place === slug) {
    return { lonLat: c.home.lonLat, name: c.home.name };
  }
  const at = destination(slug);
  return at ? { lonLat: at.lonLat, name: at.name } : null;
};

export function tripHeader(c: Constraints): TripHeader {
  const last = addDays(c.startDate, c.days - 1);
  return {
    title: `${plural(c.days, "day")} in Georgia`,
    startsAt: new Date(`${c.startDate}T00:00:00+04:00`).toISOString(),
    endsAt: new Date(`${last}T23:59:00+04:00`).toISOString(),
    party: c.party,
    pace: c.pace,
    budget: `€${c.budgetEur}`,
    prefs: {
      places: c.places,
      start: c.start,
      finish: c.finish,
      interests: c.interests,
      mobility: c.mobility,
      // What the trip's cost is worked out against (costs.ts).
      money: {
        budgetEur: c.budgetEur,
        ownCar: c.ownCar,
        freeNights: c.freeNights,
      },
      // The map pins the start and the finish here when they are in its place.
      ...(c.home ? { home: c.home } : {}),
    },
  };
}

/** Short refs ("p1"…) the model sees instead of UUIDs, in a stable order. */
export function candidateRefs(candidates: readonly Candidate[]) {
  const sorted = [...candidates].sort((a, b) => (a.id < b.id ? -1 : 1));
  const toId = new Map(sorted.map((c, i) => [`p${i + 1}`, c.id]));
  const toRef = new Map(sorted.map((c, i) => [c.id, `p${i + 1}`]));
  return { sorted, toId, toRef };
}

/** What the model is told a candidate costs, or nothing when it is free. */
const priced = (p: Candidate, askedARoom?: number): { eur?: number } => {
  if (askedARoom !== undefined) return { eur: Math.round(askedARoom) };
  const { usual } =
    p.group === "lodging"
      ? roomPrice(p.category)
      : MEAL_CATEGORIES.has(p.category)
        ? mealPrice(p.category)
        : ticketPrice(p.category);
  return usual ? { eur: usual } : {};
};

const localHhmm = (d: Date) =>
  new Date(d.getTime() + 4 * 3_600_000).toISOString().slice(11, 16);

/** "HH:MM" moved by some minutes, to the five, on a clock that does not wrap. */
const shifted = (hhmm: string, minutes: number) => {
  const m =
    Math.round(
      (Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3)) + minutes) / 5,
    ) * 5;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

/**
 * When the first day gets there and when the last has to set off home, by
 * the same drives and the same rule as the scheduler: told only the drive, a
 * model fills a day trip to Kutaisi as if it had the whole day there, and
 * both its tries miss the drive home.
 */
function dayLimits(
  c: Constraints,
  travel: TravelEstimator,
  stations: readonly Candidate[],
): { arrives?: string; leavesBy?: string } {
  // With its rests: a stop for fuel at Gori is half an hour the day does not have.
  const drive = (a: string, b: string) => {
    const from = endpointOf(c, a)?.lonLat;
    const to = endpointOf(c, b)?.lonLat;
    const minutes = from && to && a !== b ? travel.minutes(from, to) : 0;
    return minutes > IMPLICIT_LEG_MAX_MIN && from && to
      ? restedMinutes(from, to, stations, travel)
      : 0;
  };
  const there = drive(c.start, c.places[0]);
  const home = drive(c.places[c.places.length - 1], c.finish);
  return {
    ...(there ? { arrives: shifted(DAY_START[c.pace], there) } : {}),
    ...(home ? { leavesBy: shifted(c.dayEnds, HOME_BY_MIN - home) } : {}),
  };
}

export async function generate(
  c: Constraints,
  deps: GenerateDeps,
): Promise<GenerateResult> {
  const attempts: Attempt[] = [];

  // Nothing to build a day out of: say so before spending a model call. This is
  // the honest answer for an area with no curated or verified places.
  const visitable = deps.candidates.filter(
    (p) => p.group !== "lodging" && p.group !== "transport",
  );
  const uncovered = [...new Set(c.places)].filter(
    (slug) => !visitable.some((p) => p.areas.includes(slug)),
  );
  if (uncovered.length > 0) {
    return { ok: false, reason: "insufficient-coverage", attempts, uncovered };
  }

  const sights = sightsOnRoute(c);
  const required = new Set(sights.map((s) => s.id));
  // What the traveller enjoys decides what there is to see: nothing else is
  // ever put in front of the model or the fallback (interests.ts).
  // Nor anywhere they turned down on the cards, unless they also named it.
  const avoided = new Set(c.avoid);
  const candidates = distinct(
    withinInterests(
      deps.candidates.filter((p) => required.has(p.id) || !avoided.has(p.id)),
      c,
      required,
    ),
    required,
  );
  /** Of those, where the traveller has been: a must-see is one they want again. */
  const seen = new Set(
    candidates
      .filter((p) => deps.seen?.has(p.id) && !required.has(p.id))
      .map((p) => p.id),
  );
  /** Places on the route with nothing of what they enjoy: their days are meals and a walk. */
  const bare = bareAreas(candidates, c.places);
  // Every place is known to the scheduler and the validator, so a plan that
  // goes outside the interests anyway (one cached before they were the rule)
  // is told why it is wrong, not that the place does not exist.
  const places = new Map(deps.candidates.map((p) => [p.id, p]));
  const stations = deps.stations ?? [];
  /** What the validator may find on a day: the stations a drive rests at too. */
  const known = new Map([
    ...places,
    ...stations.map((s) => [s.id, s] as const),
  ]);
  const header = tripHeader(c);
  const asked = deps.asked ?? new Map<string, number>();
  /** The same, for one of the party's rooms. */
  const askedARoom = new Map(
    [...asked].map(([id, night]) => [id, night / roomsFor(c.party)] as const),
  );
  const categories = new Map([...known].map(([id, p]) => [id, p.category]));

  /** A plan's day, by its date. */
  const planDay = (plan: Plan, date: string) =>
    plan.days.find((d) => addDays(c.startDate, d.day - 1) === date);
  /** The places on the route a day of the plan is spent in. */
  const areasOf = (day: Plan["days"][number] | undefined) =>
    new Set(
      [day?.stayId, ...(day?.stops.map((s) => s.placeId) ?? [])].flatMap(
        (id) => (id ? (places.get(id)?.areas ?? []) : []),
      ),
    );
  /**
   * Somewhere of what the traveller enjoys, near a day, that the plan does not
   * go to: without one, a gap in that day is the traveller's own time, not a
   * hole to fill with something they did not choose.
   */
  const spareFor = (plan: Plan, date: string) => {
    const used = new Set(
      plan.days.flatMap((d) => d.stops.map((s) => s.placeId)),
    );
    const areas = areasOf(planDay(plan, date));
    return candidates.some(
      (p) =>
        !used.has(p.id) &&
        p.group !== "lodging" &&
        p.group !== "transport" &&
        !MEAL_CATEGORIES.has(p.category) &&
        p.areas.some((a) => areas.has(a)),
    );
  };

  /**
   * Schedule and validate. Problems are what a retry or the fallback acts on.
   * `excused` are must-sees the fallback had to drop because no day could
   * hold them: a trip without one is still a trip, where none at all is not.
   */
  const evaluate = (plan: Plan, excused: ReadonlySet<string> = new Set()) => {
    const { nodes, problems } = schedule({
      plan,
      startDate: c.startDate,
      pace: c.pace,
      places,
      travel: deps.travel,
      newId: deps.newId,
      start: endpointOf(c, c.start)?.lonLat ?? null,
      finish: endpointOf(c, c.finish),
      dayEnds: c.dayEnds,
      stations,
      home: c.home,
    });
    const doc: TripDoc = { trip: header, nodes };
    const violations = validateDoc(doc, {
      places: known,
      travel: deps.travel,
      author: "system",
    });
    const errors = violations.filter((v) => v.severity === "error");

    // A rest at a station is part of a drive, not something to see; and a
    // day that much on the road is a travel day, with nothing to see owed.
    const driving = new Map<string, number>();
    for (const n of Object.values(nodes)) {
      if (n.kind !== "transfer" && !n.meta.rest) continue;
      const day = dayKey(n.startsAt);
      driving.set(day, (driving.get(day) ?? 0) + n.durationMin);
    }
    const busyDays = new Set([
      ...Object.values(nodes)
        .filter((n) => n.kind === "visit" && !n.meta.rest)
        .map((n) => dayKey(n.startsAt)),
      ...[...driving]
        .filter(([, minutes]) => minutes >= TRAVEL_DAY_MIN)
        .map(([day]) => day),
    ]);
    const empty = Array.from({ length: c.days }, (_, i) =>
      addDays(c.startDate, i),
    )
      .filter((d) => !busyDays.has(d))
      // A day in a place with nothing of what they enjoy has nothing to see,
      // and is not broken for it.
      .filter((d) => {
        const areas = areasOf(planDay(plan, d));
        return areas.size === 0 || [...areas].some((a) => !bare.has(a));
      })
      .map((d) => `${d}: nothing to see that day`);

    const offending = new Set([
      ...problems.map((p) => p.placeId),
      ...errors.flatMap((v) =>
        v.nodeIds
          .map((id) => nodes[id]?.placeId)
          .filter((id): id is string => !!id),
      ),
    ]);
    return {
      doc,
      cost: estimate(doc, categories, undefined, (id) => asked.get(id)),
      warnings: violations.filter((v) => v.severity === "warning"),
      // Soft: a day the catalogue cannot fill with what the traveller enjoys
      // is still a day. Asked about once, of the model; never a
      // reason to throw the plan away.
      idle: [
        ...idleGaps(doc, c.dayEnds).filter((g) => spareFor(plan, g.day)),
        ...museumHeavy(plan, places, c),
        ...misplaced(plan, places, c),
        ...sameness(plan, candidates, places, c, required),
      ].map((g) => g.message),
      problems: [
        ...problems.map((p) => `${p.day}: ${p.message}`),
        ...errors.map((v) => `${v.day}: ${v.message}`),
        ...empty,
        ...routeProblems(plan, c.places, places),
        ...offInterestVisits(plan, places, c, required),
        // The same church two afternoons running is worse than an afternoon
        // free: a plan that does it is rejected, not merely asked again.
        ...repeated(plan, places, c).map((g) => g.message),
        ...mustSeeProblems(
          plan,
          sights.filter((s) => !excused.has(s.id)),
          places,
        ),
      ],
      offending,
    };
  };

  type Evaluated = ReturnType<typeof evaluate>;

  /**
   * A sound plan brought towards its budget: the dearest bed or table swapped
   * for a cheaper one nearby, as long as the plan stays as sound as it was. One
   * that cannot be brought inside it is still a trip, and says what it costs.
   */
  const withinBudget = (
    plan: Plan,
    excused?: ReadonlySet<string>,
  ): { plan: Plan; result: Evaluated } => {
    let best = { plan, result: evaluate(plan, excused) };
    const tried = new Set<string>();
    while (
      best.result.problems.length === 0 &&
      best.result.cost.standing !== "unset" &&
      best.result.cost.standing !== "within" &&
      tried.size < MAX_BUDGET_TRIES
    ) {
      const [next] = savings(
        best.plan,
        candidates,
        places,
        c.party.adults,
        tried,
        askedARoom,
      );
      if (!next) break;
      tried.add(next.key);
      const result = evaluate(next.plan, excused);
      if (
        result.problems.length === 0 &&
        result.idle.length <= best.result.idle.length &&
        result.cost.total < best.result.cost.total
      ) {
        best = { plan: next.plan, result };
      }
    }
    return best;
  };

  /**
   * A plan that is nearly right without the stops that break it: one closed
   * museum in a good week is a reason to skip the museum, not to throw the week
   * away for the template's. Null when it takes more than that, or a must-see.
   */
  const repaired = (plan: Plan): { plan: Plan; result: Evaluated } | null => {
    const visitsIn = (p: Plan) =>
      p.days.reduce(
        (n, d) => n + d.stops.filter((s) => s.kind === "visit").length,
        0,
      );
    const enough = visitsIn(plan) * MOST_OF_IT;
    let current = plan;
    for (let round = 0; round < MAX_REPAIR_ROUNDS; round++) {
      const result = evaluate(current);
      if (result.problems.length === 0) return withinBudget(current);
      // Only the first visit to a place counts; the ones after it go.
      const visited = new Set<string>();
      const next: Plan = {
        days: current.days.map((d) => ({
          ...d,
          stops: d.stops.filter((s) => {
            const again = s.kind === "visit" && visited.has(s.placeId);
            if (s.kind === "visit") visited.add(s.placeId);
            return (
              !again &&
              (required.has(s.placeId) || !result.offending.has(s.placeId))
            );
          }),
        })),
      };
      const stops = (p: Plan) => p.days.reduce((n, d) => n + d.stops.length, 0);
      if (stops(next) === stops(current) || visitsIn(next) < enough) {
        return null;
      }
      current = next;
    }
    return null;
  };

  const timed = async <T>(fn: () => Promise<T> | T) => {
    const t0 = performance.now();
    const value = await fn();
    return { value, ms: Math.round(performance.now() - t0) };
  };

  // 1. Warm-start cache. A hit is re-timed for these dates and re-validated.
  const key = cacheKey(c);
  const cached = await deps.cache.get(key);
  if (cached) {
    const {
      value: { plan, result },
      ms,
    } = await timed(() => withinBudget(cached));
    // The same plan twice is no second trip. It stays in the cache: it is only
    // this traveller who has been.
    const visits = cached.days.flatMap((d) =>
      d.stops.filter((s) => s.kind === "visit").map((s) => s.placeId),
    );
    const been = visits.filter((id) => seen.has(id)).length;
    const familiar = been > 0 && been >= visits.length * MOSTLY_SEEN;
    // A plan cached before days were checked for holes is one: re-composed.
    const sound = result.problems.length === 0 && result.idle.length === 0;
    const ok = sound && !familiar;
    attempts.push({
      source: "cache",
      ok,
      invented: [],
      problems: [
        ...result.problems,
        ...result.idle,
        ...(familiar
          ? [`${been} of its ${visits.length} visits are on another trip`]
          : []),
      ],
      ms,
    });
    if (ok) {
      return {
        ok,
        source: "cache",
        doc: result.doc,
        plan,
        warnings: result.warnings,
        cost: result.cost,
        attempts,
      };
    }
    if (!sound) await deps.cache.drop(key);
  }

  // 2. The model, then one retry with its rejection as feedback.
  const { sorted, toId } = candidateRefs(candidates);
  const centre: LonLat = sorted.length
    ? [
        sorted.reduce((s, p) => s + p.lonLat[0], 0) / sorted.length,
        sorted.reduce((s, p) => s + p.lonLat[1], 0) / sorted.length,
      ]
    : [44.79, 41.72];
  const limits = dayLimits(c, deps.travel, stations);
  const input: ComposeInput = {
    constraints: c,
    candidates: sorted.map((p, i) => ({
      ref: `p${i + 1}`,
      name: p.name,
      category: p.category,
      group: p.group,
      lonLat: p.lonLat,
      outdoor: p.outdoor,
      area: p.area,
      areas: p.areas,
      hours: deps.describeHours(p),
      ...(p.rating ? { rating: p.rating } : {}),
      ...(required.has(p.id) ? { mustSee: true as const } : {}),
      ...(p.guides ? { guides: p.guides } : {}),
      ...(seen.has(p.id) ? { seen: true as const } : {}),
      ...priced(p, askedARoom.get(p.id)),
    })),
    days: Array.from({ length: c.days }, (_, i) => {
      const date = addDays(c.startDate, i);
      const sun = sunWindow(date, centre, CIVIL);
      return {
        day: i + 1,
        date,
        weekday: new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", {
          weekday: "long",
          timeZone: "UTC",
        }),
        dawn: sun ? localHhmm(sun.rise) : "",
        dusk: sun ? localHhmm(sun.set) : "",
        ...(i === 0 ? { arrives: limits.arrives } : {}),
        ...(i === c.days - 1 ? { leavesBy: limits.leavesBy } : {}),
      };
    }),
  };

  let feedback: ComposeFeedback | undefined;
  /** A plan that is valid but leaves holes in its days: kept, in case the retry does no better. */
  let sparse: { source: Source; plan: Plan; result: Evaluated } | undefined;
  /** The best of the plans that were wrong, without what was wrong with it. */
  let mended: { source: Source; plan: Plan; result: Evaluated } | undefined;
  for (const source of ["model", "retry"] as const) {
    const t0 = performance.now();
    let refPlan: RefPlan;
    try {
      refPlan = await deps.compose(input, feedback);
    } catch (error) {
      attempts.push({
        source,
        ok: false,
        invented: [],
        problems: [],
        error: (error as Error).message,
        ms: Math.round(performance.now() - t0),
      });
      continue;
    }

    const { plan: composed, invented } = resolveRefs(refPlan, toId);
    const priced = invented.length === 0 ? withinBudget(composed) : undefined;
    const plan = priced?.plan ?? composed;
    const result = priced?.result;
    const problems = result?.problems ?? [];
    const idle = result?.idle ?? [];
    const ok = invented.length === 0 && problems.length === 0;
    attempts.push({
      source,
      ok: ok && idle.length === 0,
      invented,
      problems: [...problems, ...idle],
      ms: Math.round(performance.now() - t0),
    });
    if (ok && result && idle.length === 0) {
      // One made around where this traveller has been is nobody else's.
      if (seen.size === 0) await deps.cache.put(key, plan);
      return {
        ok,
        source,
        doc: result.doc,
        plan,
        warnings: result.warnings,
        cost: result.cost,
        attempts,
      };
    }
    if (ok && result) {
      if (!sparse || idle.length < sparse.result.idle.length) {
        sparse = { source, plan, result };
      }
      feedback = { previous: refPlan, invented, problems: idle };
      continue;
    }
    if (result) {
      const fixed = repaired(plan);
      if (
        fixed &&
        (!mended || fixed.result.idle.length < mended.result.idle.length)
      ) {
        mended = { source, ...fixed };
      }
    }
    // What is wrong, then what could be better: one retry has to do for both.
    feedback = {
      previous: refPlan,
      invented,
      problems: [...problems, ...idle],
    };
  }

  // Two goes at a fuller day did not get one. Still a valid trip, and a better
  // one than the template's: it is what the traveller gets, and it is not
  // cached, so the next request tries again. Failing that, one that was wrong,
  // less the stops that made it so.
  const kept = sparse ?? mended;
  if (kept) {
    return {
      ok: true,
      source: kept.source,
      doc: kept.result.doc,
      plan: kept.plan,
      warnings: kept.result.warnings,
      cost: kept.result.cost,
      attempts,
    };
  }

  // 3. The fallback: drop whatever it tripped on and try again.
  const exclude = new Set<string>();
  for (let round = 0; round < MAX_FALLBACK_ROUNDS; round++) {
    const { value, ms } = await timed(() => {
      const plan = fallbackPlan(c, candidates, exclude, stations, seen);
      return withinBudget(plan, exclude);
    });
    const { plan, result } = value;
    const ok = result.problems.length === 0;
    attempts.push({
      source: "template",
      ok,
      invented: [],
      problems: result.problems,
      ms,
    });
    if (ok) {
      return {
        ok,
        source: "template",
        doc: result.doc,
        plan,
        warnings: result.warnings,
        cost: result.cost,
        attempts,
      };
    }
    const before = exclude.size;
    for (const id of result.offending) exclude.add(id);
    if (exclude.size === before) break; // nothing left to drop
  }

  return {
    ok: false,
    reason: "insufficient-coverage",
    attempts,
    uncovered: [],
  };
}
