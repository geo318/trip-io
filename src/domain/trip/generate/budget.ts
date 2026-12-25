import { ratingScore } from "../../catalogue/ratings.ts";
import { haversineM } from "../../geo.ts";
import { mealPrice, roomPrice } from "../costs.ts";
import { NOT_A_MEAL } from "./balance.ts";
import type { Candidate, Plan } from "./plan.ts";

// Bringing a plan inside its budget. A model told "€700" cannot add up a week,
// so the plan is priced once it has times (costs.ts), and while it costs too
// much the dearest bed or table in it is given up for a cheaper one close by.
// What there is to see is never touched: it is what the trip is for. Each
// change is a whole plan, which the pipeline schedules and checks like any
// other before it is taken.

/** A cheaper bed is still in the same part of town, a table on the same street. */
const BED_WITHIN_M = 5_000;
const TABLE_WITHIN_M = 1_500;

const LUNCH_HOUR = 13;

export type Saving = {
  /** Names the change: a refused one is not offered again. */
  key: string;
  plan: Plan;
  /** Roughly, for one room or one adult: only to try the biggest first. */
  saves: number;
};

/**
 * One change for each bed and table that has a cheaper stand-in, the biggest
 * saving first. `refused` are the keys of changes that did not hold, because
 * the place was shut, say: the next best is offered in their stead.
 */
export function savings(
  plan: Plan,
  candidates: readonly Candidate[],
  places: ReadonlyMap<string, Candidate>,
  adults: number,
  refused: ReadonlySet<string> = new Set(),
  /** What a room really costs for a night at the places that said (stay-rates.ts). */
  asked: ReadonlyMap<string, number> = new Map(),
): Saving[] {
  const eatenAt = new Set(
    plan.days.flatMap((d) => d.stops.map((s) => s.placeId)),
  );
  const liked = (p: Candidate) => (p.rating ? ratingScore(p.rating) : 0);
  /** The best thought of the nearby places that cost less than this one. */
  const instead = (
    was: Candidate,
    withinM: number,
    options: readonly Candidate[],
    cost: (p: Candidate) => number,
    allowed: (p: Candidate) => boolean,
  ) =>
    options
      .filter(
        (p) =>
          p.id !== was.id &&
          allowed(p) &&
          cost(p) < cost(was) &&
          haversineM(p.lonLat, was.lonLat) <= withinM,
      )
      .sort(
        (a, b) =>
          liked(b) - liked(a) || cost(a) - cost(b) || (a.id < b.id ? -1 : 1),
      )[0];

  const out: Saving[] = [];

  const beds = candidates.filter((p) => p.group === "lodging");
  const usualRoom = (p: Candidate) => roomPrice(p.category).usual;
  const room = (p: Candidate) => asked.get(p.id) ?? usualRoom(p);
  // A real price against a usual one says little: a hotel asking more than
  // hotels usually do is no reason to take the one next door that nobody has
  // asked. Such a bed has to be of a cheaper kind as well.
  const trulyCheaper = (was: Candidate, p: Candidate) =>
    asked.has(was.id) === asked.has(p.id) || usualRoom(p) < usualRoom(was);
  for (const id of new Set(plan.days.map((d) => d.stayId))) {
    const was = id ? places.get(id) : undefined;
    if (!was) continue;
    const key = (p: Candidate) => `${was.id}>${p.id}`;
    // A bed already slept in on another night will do for this one too.
    const now = instead(
      was,
      BED_WITHIN_M,
      beds,
      room,
      (p) => !refused.has(key(p)) && trulyCheaper(was, p),
    );
    if (!now) continue;
    const nights = plan.days.filter((d) => d.stayId === was.id).length;
    out.push({
      key: key(now),
      saves:
        (nights * (room(was) - room(now)) * Math.ceil(adults / 2)) / adults,
      plan: {
        days: plan.days.map((d) =>
          d.stayId === was.id ? { ...d, stayId: now.id } : d,
        ),
      },
    });
  }

  const tables = candidates.filter(
    (p) => p.group === "food" && !NOT_A_MEAL.has(p.category),
  );
  plan.days.forEach((day, i) => {
    day.stops.forEach((stop, j) => {
      const was = places.get(stop.placeId);
      if (stop.kind !== "meal" || !was) return;
      const cost = (p: Candidate) =>
        mealPrice(p.category, stop.slot === "evening" ? 19 : LUNCH_HOUR).usual;
      // Shut for this meal is not shut for another, so the key names the meal.
      const key = (p: Candidate) => `${i}.${j}:${was.id}>${p.id}`;
      const now = instead(
        was,
        TABLE_WITHIN_M,
        tables,
        cost,
        (p) => !eatenAt.has(p.id) && !refused.has(key(p)),
      );
      if (!now) return;
      out.push({
        key: key(now),
        saves: cost(was) - cost(now),
        plan: {
          days: plan.days.map((d, k) =>
            k !== i
              ? d
              : {
                  ...d,
                  stops: d.stops.map((s, l) =>
                    l === j ? { ...s, placeId: now.id } : s,
                  ),
                },
          ),
        },
      });
    });
  });

  return out.sort((a, b) => b.saves - a.saves);
}
