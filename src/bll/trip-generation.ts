import { randomUUID } from "node:crypto";
import {
  candidatesByIds,
  candidatesInArea,
  guideCounts,
  highlightSights,
  stationsAlong,
} from "../dal/places.ts";
import {
  cancelRequest,
  claimRequest,
  finishRequest,
  planCache,
  recordGeneration,
  releaseRequest,
  requestState,
} from "../dal/plans.ts";
import { visitedPlaces } from "../dal/trips.ts";
import type { Tx } from "../dal/tx.ts";
import {
  type Destination,
  destination,
  destinationName,
} from "../domain/catalogue/destinations.ts";
import { type LonLat, simplifyLine } from "../domain/geo.ts";
import type { RoutesProvider } from "../domain/route/contract.ts";
import type { TripDoc } from "../domain/trip/document.ts";
import { cacheKey } from "../domain/trip/generate/cache-key.ts";
import {
  CANDIDATE_LIMIT,
  CANDIDATES_PER_AREA_MIN,
  describeHours,
} from "../domain/trip/generate/candidates.ts";
import {
  type Constraints,
  type Interest,
  type MustSee,
  sightsOnRoute,
} from "../domain/trip/generate/constraints.ts";
import { assess, reasons } from "../domain/trip/generate/feasibility.ts";
import { highlightCategories } from "../domain/trip/generate/highlights.ts";
import { sightCategories } from "../domain/trip/generate/intake.ts";
import { plannableCategories } from "../domain/trip/generate/interests.ts";
import {
  type Attempt,
  type Composer,
  generate,
  type PlanCache,
  type Source,
  tripHeader as tripHeaderFor,
} from "../domain/trip/generate/pipeline.ts";
import type { Candidate } from "../domain/trip/generate/plan.ts";
import { longDrives, ROAD_SIMPLIFY_M } from "../domain/trip/generate/roads.ts";
import { straightLineTravel } from "../domain/trip/travel.ts";
import type { Violation } from "../domain/trip/validate.ts";
import { composeWithOpenAI } from "../infra/openai-composer.ts";
import { type RatingDeps, ratedInArea } from "./ratings.ts";
import { computeRoute, type RouteLimits } from "./route.ts";
import { nightlyPrices, type StayRateDeps } from "./stay-rates.ts";
import {
  type AppendFailure,
  addAllOps,
  createTripWith,
} from "./trip-document.ts";

// Generating a trip: gather what the planner may choose from, run the pipeline,
// write the result. The pipeline itself is pure and lives in the domain; this is
// where it meets the catalogue and the log.

/** Sights the guides know best that each destination adds to its share. */
const GUIDED_PER_AREA = 15;

/**
 * Places across the requested destinations — curated first, verified filling
 * in — spread evenly so one dense destination can't crowd the others out of the
 * prompt, with the places travellers rate best in each on top, and the sights
 * the local guides list and take their tours to. A place that
 * lies in two of them (Telavi, when Kakheti was asked for too) comes back
 * once, and knows both. The sights the traveller asked for by name are
 * candidates on top of the share, for the destination they asked for them in.
 */
export async function loadCandidates(
  places: readonly string[],
  limit = CANDIDATE_LIMIT,
  ratings?: RatingDeps,
  mustSee: readonly MustSee[] = [],
  interests: readonly Interest[] = [],
): Promise<Candidate[]> {
  const liked = interests.flatMap((i) => sightCategories[i]);
  // Only what a plan for these interests may use: what they enjoy, meals and beds.
  const allowed = plannableCategories(interests);
  // A round trip names its start twice; it is still one place to retrieve.
  const wanted = [...new Set(places)].flatMap(
    (slug) => destination(slug) ?? [],
  );
  const perArea = Math.max(
    CANDIDATES_PER_AREA_MIN,
    Math.ceil(limit / Math.max(1, wanted.length)),
  );
  // What travellers rate best comes first, and on top of the share: a town's
  // best restaurant is a candidate whether or not its category's turn came.
  const [perAreaResults, guided, asked] = await Promise.all([
    Promise.all(
      wanted.flatMap((d) => [
        ratings ? ratedInArea(d, ratings, allowed) : [],
        candidatesInArea(d, perArea, liked, allowed),
      ]),
    ),
    // What the guides know is a preference: a trip is planned without it.
    Promise.all(wanted.map((d) => guidedSights(d, interests).catch(() => []))),
    candidatesByIds(mustSee.map((s) => s.id)),
  ]);
  const sights = asked.flatMap((c) => {
    const place = mustSee.find((s) => s.id === c.id)?.place;
    return place ? [{ ...c, area: place, areas: [place] }] : [];
  });
  const all = merged([...perAreaResults.flat(), ...guided.flat(), ...sights]);
  const guides = await guideCounts(all.map((p) => p.id)).catch(
    () => new Map<string, NonNullable<Candidate["guides"]>>(),
  );
  return all.map((p) => {
    const known = guides.get(p.id);
    return known ? { ...p, guides: known } : p;
  });
}

/** The sights of what the traveller enjoys that the guides list or tour in one destination. */
async function guidedSights(
  d: Destination,
  interests: readonly Interest[],
): Promise<Candidate[]> {
  const known = await highlightSights(
    d.match,
    highlightCategories(interests),
    GUIDED_PER_AREA,
  );
  const places = await candidatesByIds(
    known.filter((s) => s.listedBy + s.tours > 0).map((s) => s.id),
  );
  return places.map((p) => ({ ...p, area: d.slug, areas: [d.slug] }));
}

/**
 * One candidate per place, knowing every area it was found for and its
 * rating, whichever search found it.
 */
export function merged(found: readonly Candidate[]): Candidate[] {
  const byId = new Map<string, Candidate>();
  for (const c of found) {
    const known = byId.get(c.id);
    if (!known) {
      byId.set(c.id, c);
      continue;
    }
    const rating = known.rating ?? c.rating;
    byId.set(c.id, {
      ...known,
      areas: [...new Set([...known.areas, ...c.areas])],
      ...(rating ? { rating } : {}),
    });
  }
  return [...byId.values()];
}

export type StationDeps = {
  /** The road from one point to another, as driven; null when there is none to be had. */
  road: (from: LonLat, to: LonLat) => Promise<LonLat[] | null>;
  find: typeof stationsAlong;
};

/**
 * The fuel stations along the trip's long drives (roads.ts), where the
 * scheduler rests them (rests.ts). Each road is routed and searched once,
 * whichever way it is driven. A road that cannot be routed has no stations,
 * and its drive goes without a rest: a rest is a kindness, never a reason to
 * fail.
 */
export async function loadStations(
  c: Pick<Constraints, "start" | "places" | "finish">,
  deps: StationDeps,
): Promise<Candidate[]> {
  const roads = new Map<string, Promise<Candidate[]>>();
  for (const drive of longDrives(c)) {
    const from = destination(drive.from);
    const to = destination(drive.to);
    const key = [drive.from, drive.to].sort().join("|");
    if (!from || !to || roads.has(key)) continue;
    roads.set(
      key,
      deps
        .road(from.lonLat, to.lonLat)
        .then((road) =>
          road ? deps.find(simplifyLine(road, ROAD_SIMPLIFY_M)) : [],
        )
        .catch(() => []),
    );
  }
  const found = (await Promise.all(roads.values())).flat();
  return [...new Map(found.map((s) => [s.id, s])).values()];
}

/** The road as the routing provider drives it, through the same limits as any route. */
const routedRoad =
  (
    provider: RoutesProvider,
    userId: string | null,
    limits: RouteLimits | undefined,
  ): StationDeps["road"] =>
  async (from, to) => {
    const outcome = await computeRoute(
      {
        mode: "drive",
        stops: [{ lonLat: from }, { lonLat: to }],
        departure: "now",
        alternatives: false,
      },
      userId ?? "anonymous",
      limits ? { provider, limits } : { provider },
    );
    return outcome.ok ? (outcome.answer.routes[0]?.path ?? null) : null;
  };

export type GeneratedTrip = {
  ok: true;
  tripId: string;
  source: Source;
  head: string;
  doc: TripDoc;
  /** Warnings only (pace, unknown hours); errors never get this far. */
  warnings: Violation[];
};

export type GenerationFailure =
  /** The request cannot be done, whatever places there are. No plan was attempted. */
  | { ok: false; reason: "impossible"; explanations: string[] }
  | {
      ok: false;
      reason: "insufficient-coverage";
      attempts: Attempt[];
      explanations: string[];
    }
  /** The plan validated on the way out and not on the way in: a bug, not an input problem. */
  | { ok: false; reason: "rejected"; failure: AppendFailure }
  /** The traveller called it off while it was being composed: nothing was written. */
  | { ok: false; reason: "cancelled" };

const listed = (names: string[]) =>
  names.length > 1
    ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`
    : (names[0] ?? "");

/** Scheduler and validator problems carry their day; the route's do not. */
const DATED = /^\d{4}-\d\d-\d\d: /;

/**
 * Why no plan came out, for the traveller: which places have nothing to visit,
 * or what the last attempt could not fit. A failure is explained in terms of
 * what they asked for, never as "something went wrong".
 */
function explain(
  wanted: Constraints,
  failed: { attempts: Attempt[]; uncovered: string[] },
): string[] {
  if (failed.uncovered.length) {
    const names = listed(failed.uncovered.map(destinationName));
    return [
      `I don’t have checked places to visit in ${names} yet, so I can’t plan a day there. Take ${failed.uncovered.length === 1 ? "it" : "them"} out, or choose somewhere nearby.`,
    ];
  }
  const last = failed.attempts.findLast((a) => a.problems.length > 0);
  const route = last?.problems.filter((p) => !DATED.test(p)) ?? [];
  if (route.length) {
    return [
      `I couldn’t fit ${listed([...new Set(wanted.places)].map(destinationName))} into ${wanted.days} ${wanted.days === 1 ? "day" : "days"}: ${route.join("; ")}. Add a day, or take a place out.`,
    ];
  }
  const days = (last?.problems ?? [])
    .slice(0, 3)
    .map((p) => p.replace(DATED, ""));
  return [
    days.length
      ? `I couldn’t build days that hold together for this trip: ${days.join("; ")}. Try other dates or a slower pace.`
      : "There aren’t enough checked places for this trip yet. Try other places, or fewer days.",
  ];
}

export type PlanOptions = {
  compose?: Composer;
  /** Routes the long drives, to find the stations they rest at. Without one they do not rest. */
  roads?: RoutesProvider;
  /** What those roads may spend; the server's configured limits, not the defaults. */
  routeLimits?: RouteLimits;
  /** What travellers rate the places in each destination. Without it nothing is rated. */
  ratings?: RatingDeps;
  /** What hotels ask. Without it every bed is at the usual price of its kind. */
  stayRates?: StayRateDeps;
  /** Where plans are kept between requests; the shared plan cache unless told otherwise. */
  cache?: PlanCache;
  /** Places the traveller visits on their other trips. */
  seen?: ReadonlySet<string>;
};

/**
 * The plan for a request, written nowhere: the candidates and stations it was
 * chosen from, and what the pipeline made of them. `generateTrip` writes it;
 * the planner eval (scripts/dev/planner-eval.ts) reads it.
 */
export async function planTrip(
  wanted: Constraints,
  userId: string | null,
  {
    compose = composeWithOpenAI,
    roads,
    routeLimits,
    ratings,
    stayRates,
    cache = planCache,
    seen,
  }: PlanOptions = {},
): Promise<
  | { possible: false; explanations: string[] }
  | {
      possible: true;
      candidates: Candidate[];
      stations: Candidate[];
      result: Awaited<ReturnType<typeof generate>>;
    }
> {
  // The screen judged the request before sending it; this is the same
  // judgement again, because the screen is not what decides.
  const verdict = assess(wanted);
  if (!verdict.possible) {
    return { possible: false, explanations: reasons(verdict) };
  }

  const [candidates, stations] = await Promise.all([
    loadCandidates(
      wanted.places,
      CANDIDATE_LIMIT,
      ratings,
      sightsOnRoute(wanted),
      wanted.interests,
    ),
    roads
      ? loadStations(wanted, {
          road: routedRoad(roads, userId, routeLimits),
          find: stationsAlong,
        })
      : [],
  ]);
  const asked = stayRates
    ? await nightlyPrices(candidates, wanted, userId, stayRates)
    : undefined;
  const result = await generate(wanted, {
    compose,
    cache,
    candidates,
    stations,
    travel: straightLineTravel,
    newId: randomUUID,
    describeHours,
    seen,
    asked,
  });
  return { possible: true, candidates, stations, result };
}

/** The request was called off, or built by another call, as the trip was written. */
class Unwanted extends Error {}

/**
 * Constraints in, a saved trip out: retrieve candidates, run the pipeline, mint
 * the trip and write the plan as its first patch. Every outcome, success or
 * not, leaves a row in the generation log.
 *
 * The model runs inline — a plan takes tens of seconds, and there is no job
 * queue until Phase 3.
 */
export async function generateTrip(
  wanted: Constraints,
  userId: string | null,
  {
    stillWanted = async () => true,
    finish,
    ...options
  }: Omit<PlanOptions, "cache"> & {
    /** Asked once the plan is ready and before anything is written. */
    stillWanted?: () => Promise<boolean>;
    /**
     * Marks the build request done, in the transaction that writes the trip.
     * False, when it is no longer wanted, and no trip is written.
     */
    finish?: (tripId: string, tx: Tx) => Promise<boolean>;
  } = {},
): Promise<GeneratedTrip | GenerationFailure> {
  const key = cacheKey(wanted);
  // Their other trips make this one different, and never stop it being made.
  const seen =
    options.seen ??
    (userId
      ? await visitedPlaces(userId).catch(() => new Set<string>())
      : undefined);
  const planned = await planTrip(wanted, userId, { ...options, seen });
  if (!planned.possible) {
    await recordGeneration(null, key, "failed", []);
    return {
      ok: false,
      reason: "impossible",
      explanations: planned.explanations,
    };
  }
  const { result } = planned;

  if (!result.ok) {
    await recordGeneration(null, key, "failed", result.attempts);
    return {
      ok: false,
      reason: "insufficient-coverage",
      attempts: result.attempts,
      explanations: explain(wanted, result),
    };
  }

  if (!(await stillWanted())) {
    await recordGeneration(null, key, "cancelled", result.attempts);
    return { ok: false, reason: "cancelled" };
  }

  // The generated plan enters the log as its own patch, and is validated once
  // more on the way in — the store trusts nothing it didn't check itself.
  const written = await createTripWith(
    tripHeaderFor(wanted),
    userId,
    {
      intent: "Generated plan",
      ops: addAllOps(result.doc),
      author: "system",
      meta: { source: result.source },
    },
    async (tripId, tx) => {
      if (finish && !(await finish(tripId, tx))) throw new Unwanted();
    },
  ).catch((error: unknown) => {
    if (error instanceof Unwanted) return null;
    throw error;
  });
  if (!written) {
    await recordGeneration(null, key, "cancelled", result.attempts);
    return { ok: false, reason: "cancelled" };
  }
  if (!written.ok) {
    await recordGeneration(null, key, "failed", result.attempts);
    return { ok: false, reason: "rejected", failure: written };
  }
  // The trip exists by now: a log line that cannot be written is not a failure.
  await recordGeneration(
    written.tripId,
    key,
    result.source,
    result.attempts,
  ).catch((error) => console.error("generation log", error));

  return {
    ok: true,
    tripId: written.tripId,
    source: result.source,
    head: written.patchId,
    doc: written.doc,
    warnings: written.violations,
  };
}

export type BuildOutcome =
  | { kind: "built"; trip: GeneratedTrip }
  /** This request was built before: the same trip, not another. */
  | { kind: "existing"; tripId: string }
  /** Another call holds this request and is still composing. */
  | { kind: "in-progress" }
  | { kind: "cancelled" }
  | {
      kind: "failed";
      failure: Exclude<GenerationFailure, { reason: "cancelled" }>;
    };

export type BuildDeps = {
  claim: typeof claimRequest;
  finish: typeof finishRequest;
  release: typeof releaseRequest;
  state: typeof requestState;
  generate: typeof generateTrip;
};

/**
 * `generateTrip`, at most once per request id. The browser mints the id when
 * the traveller asks for the build, so a reload, the back button or a second
 * tab asks for the same build: the first call composes it and the rest are told
 * where it stands. A failed build releases the id, so trying again works.
 */
export async function buildTripOnce(
  requestId: string,
  wanted: Constraints,
  userId: string,
  overrides: Partial<BuildDeps> = {},
): Promise<BuildOutcome> {
  const deps: BuildDeps = {
    claim: claimRequest,
    finish: finishRequest,
    release: releaseRequest,
    state: requestState,
    generate: generateTrip,
    ...overrides,
  };

  const claim = await deps.claim(requestId, userId);
  if (claim.status === "done")
    return { kind: "existing", tripId: claim.tripId };
  if (claim.status === "pending") return { kind: "in-progress" };
  if (claim.status === "cancelled") return { kind: "cancelled" };

  let result: Awaited<ReturnType<typeof generateTrip>>;
  try {
    result = await deps.generate(wanted, userId, {
      stillWanted: async () =>
        (await deps.state(requestId, userId))?.status === "pending",
      finish: (tripId, tx) => deps.finish(requestId, tripId, tx),
    });
  } catch (error) {
    await deps.release(requestId);
    throw error;
  }

  if (result.ok) return { kind: "built", trip: result };
  if (result.reason === "cancelled") {
    // Not wanted any more, or a second call for it got there first.
    const now = await deps.state(requestId, userId);
    return now?.status === "done"
      ? { kind: "existing", tripId: now.tripId }
      : { kind: "cancelled" };
  }
  await deps.release(requestId);
  return { kind: "failed", failure: result };
}

/** Where one of the traveller's build requests stands, or null if they have none by that id. */
export const buildState = (requestId: string, userId: string) =>
  requestState(requestId, userId);

/** Calls a build off. False when it had already finished: the trip exists. */
export const cancelBuild = (requestId: string, userId: string) =>
  cancelRequest(requestId, userId);
