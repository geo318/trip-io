import { type SightKind, sightKind } from "../../catalogue/kinds.ts";
import { popularity } from "../../catalogue/popularity.ts";
import { haversineM } from "../../geo.ts";
import type { Pace } from "../document.ts";
import { type Imbalance, NOT_A_MEAL, STAGES } from "./balance.ts";
import type { Constraints } from "./constraints.ts";
import { MEAL_CATEGORIES, visitCategories } from "./interests.ts";
import type { Candidate, Plan } from "./plan.ts";
import { addDays } from "./schedule.ts";

// A trip of one thing over and over: five churches in a day because churches
// rate well, a traveller who chose food and nature and got only nature, dinner
// at the same restaurant four nights running. Like balance.ts, this is feedback
// for the composer and never a reason to throw a plan away, and it only speaks
// when there is something else nearby to go to: a village with three churches
// and nothing more is three churches.

/** Sights of one kind a day may have before it is the same thing again. */
export const MAX_OF_A_KIND: Record<Pace, number> = {
  relaxed: 2,
  moderate: 2,
  packed: 3,
};
/** Fewer visits than this in a trip, and there is no pattern to speak of. */
const ENOUGH_TO_JUDGE = 4;
/** Past this share of the trip's visits, one kind is what the trip is. */
const MAX_SHARE = 0.5;
/** Places on a route a plan has to visit one of the best known of. */
const BEST_KNOWN = 3;
/** Rated 4.5 by hundreds, or on several guides and tours: a sight people come for. */
const WELL_KNOWN = 1.5;
/** Two entries of one name this close are one place entered twice. */
const SAME_PLACE_M = 300;

/** How well known a candidate is, by its reviews, the guides and their tours. */
export const fame = (p: Candidate) =>
  popularity({
    ...(p.rating ? { rating: p.rating } : {}),
    listedBy: p.guides?.listedBy ?? 0,
    tours: p.guides?.tours ?? 0,
    curated: p.tier === "curated",
  });

const isSight = (p: Candidate) =>
  sightKind(p.category) !== null && !STAGES.has(p.category);

const byFame = (a: Candidate, b: Candidate) =>
  fame(b) - fame(a) || (a.id < b.id ? -1 : 1);

const named = (ps: readonly Candidate[]) =>
  ps
    .slice(0, 3)
    .map((p) => `"${p.name}"`)
    .join(", ");

/**
 * The candidates with each place in once. The catalogue holds some sights
 * twice, from two sources, and a plan that visits both goes to the same church
 * two days running. The one kept is the one asked for, then the better known.
 */
export function distinct(
  candidates: readonly Candidate[],
  required: ReadonlySet<string>,
): Candidate[] {
  const kept = new Map<string, Candidate[]>();
  const order = [...candidates].sort(
    (a, b) =>
      Number(required.has(b.id)) - Number(required.has(a.id)) || byFame(a, b),
  );
  const ids = new Set<string>();
  for (const p of order) {
    const key = `${p.group}:${p.name
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim()}`;
    const same = kept.get(key) ?? [];
    if (
      !required.has(p.id) &&
      same.some((k) => haversineM(k.lonLat, p.lonLat) <= SAME_PLACE_M)
    ) {
      continue;
    }
    kept.set(key, [...same, p]);
    ids.add(p.id);
  }
  return candidates.filter((p) => ids.has(p.id));
}

/** What a plan has too much of, or none of, and what could go in its place. */
export function sameness(
  plan: Plan,
  candidates: readonly Candidate[],
  places: ReadonlyMap<string, Candidate>,
  c: Pick<Constraints, "interests" | "pace" | "places" | "startDate">,
  required: ReadonlySet<string>,
): Imbalance[] {
  const out: Imbalance[] = [];
  const dateOf = (day: number) => addDays(c.startDate, day - 1);
  const used = new Set(plan.days.flatMap((d) => d.stops.map((s) => s.placeId)));
  const sights = candidates.filter(isSight).sort(byFame);
  /** Sights not in the plan, in these places, that pass the test: best known first. */
  const spare = (areas: ReadonlySet<string>, test: (p: Candidate) => boolean) =>
    sights.filter(
      (p) => !used.has(p.id) && test(p) && p.areas.some((a) => areas.has(a)),
    );

  /** Another kind of sight worth the change: one somebody has a word to say for. */
  const instead = (areas: ReadonlySet<string>, kind: SightKind) =>
    spare(areas, (p) => sightKind(p.category) !== kind && fame(p) > 0);

  const visits = plan.days.flatMap((d) =>
    d.stops.flatMap((s) => {
      const place = places.get(s.placeId);
      const kind = place && sightKind(place.category);
      return s.kind === "visit" && place && kind
        ? [{ day: d.day, place, kind }]
        : [];
    }),
  );
  const everywhere = new Set<string>(c.places);
  const areasOn = (day: number) =>
    new Set(
      visits.filter((v) => v.day === day).flatMap((v) => [...v.place.areas]),
    );
  const tally = (of: typeof visits) => {
    const counts = new Map<SightKind, typeof visits>();
    for (const v of of) counts.set(v.kind, [...(counts.get(v.kind) ?? []), v]);
    return [...counts];
  };

  // A day of one kind.
  const crowded = new Set<SightKind>();
  for (const { day } of plan.days) {
    for (const [kind, of] of tally(visits.filter((v) => v.day === day))) {
      // Museums have a rule of their own, unless they were chosen (balance.ts).
      if (kind === "museums and galleries" && !c.interests.includes("culture"))
        continue;
      const chosen = of.filter((v) => !required.has(v.place.id));
      if (of.length <= MAX_OF_A_KIND[c.pace] || chosen.length === 0) continue;
      const other = instead(areasOn(day), kind);
      if (!other.length) continue;
      crowded.add(kind);
      out.push({
        day: dateOf(day),
        message: `${dateOf(day)}: ${of.length} ${kind} in one day (${named(of.map((v) => v.place))}). Keep at most ${MAX_OF_A_KIND[c.pace]} and put something different in place of the rest, such as ${named(other)}`,
      });
    }
  }

  // A trip of one kind.
  if (visits.length >= ENOUGH_TO_JUDGE) {
    for (const [kind, of] of tally(visits)) {
      if (of.length <= visits.length * MAX_SHARE || crowded.has(kind)) continue;
      if (of.every((v) => required.has(v.place.id))) continue;
      const other = instead(everywhere, kind);
      if (!other.length) continue;
      out.push({
        day: dateOf(1),
        message: `The trip is mostly ${kind}: ${of.length} of its ${visits.length} visits. Swap some for other kinds of sight, such as ${named(other)}`,
      });
    }
  }

  // Something they said they enjoy, and none of it.
  if (visits.length >= c.interests.length) {
    for (const interest of c.interests) {
      const of = (p: Candidate) =>
        (visitCategories[interest] as readonly string[]).includes(p.category) &&
        !MEAL_CATEGORIES.has(p.category);
      if (visits.some((v) => of(v.place))) continue;
      const missing = spare(everywhere, of);
      if (!missing.length) continue;
      out.push({
        day: dateOf(1),
        message: `The traveller chose ${interest}, and no day has any. Visit at least one, such as ${named(missing)}`,
      });
    }
  }

  // A place on the route, and nothing it is known for.
  for (const slug of new Set(c.places)) {
    const best = sights
      .filter((p) => p.areas.includes(slug) && fame(p) >= WELL_KNOWN)
      .slice(0, BEST_KNOWN);
    if (!best.length || best.some((p) => used.has(p.id))) continue;
    const day = visits.find((v) => v.place.areas.includes(slug))?.day ?? 1;
    out.push({
      day: dateOf(day),
      message: `${dateOf(day)}: the time in ${slug} leaves out everything it is best known for. Visit at least one of ${named(best)}`,
    });
  }

  // The same table again, with others to try.
  const tables = candidates.filter(
    (p) => p.group === "food" && !NOT_A_MEAL.has(p.category) && !used.has(p.id),
  );
  const eaten = new Set<string>();
  for (const d of plan.days) {
    for (const s of d.stops) {
      if (s.kind !== "meal" || s.slot === "morning") continue;
      const place = places.get(s.placeId);
      if (!place) continue;
      const again = eaten.has(place.id);
      eaten.add(place.id);
      if (!again) continue;
      const other = tables
        .filter((p) => p.areas.some((a) => place.areas.includes(a)))
        .sort(byFame);
      if (!other.length) continue;
      out.push({
        day: dateOf(d.day),
        message: `${dateOf(d.day)}: "${place.name}" again. Eat somewhere new, such as ${named(other)}`,
      });
    }
  }
  return out;
}
