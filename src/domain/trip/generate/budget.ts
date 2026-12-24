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
  /** The same place given up for the same one, whichever plan it is in. */
  key: string;
  plan: Plan;
  /** Roughly, for one room or one adult: only to try the biggest first. */
  saves: number;
};

/** Every single change that makes the plan cheaper, the biggest saving first. */
export function savings(
  plan: Plan,
  candidates: readonly Candidate[],
  places: ReadonlyMap<string, Candidate>,
  adults: number,
): Saving[] {
  const used = new Set(
    plan.days.flatMap((d) => [d.stayId, ...d.stops.map((s) => s.placeId)]),
  );
  const liked = (p: Candidate) => (p.rating ? ratingScore(p.rating) : 0);
  /** The best thought of the nearby places that cost less than this one. */
  const instead = (
    was: Candidate,
    withinM: number,
    options: readonly Candidate[],
    cost: (p: Candidate) => number,
  ) =>
    options
      .filter(
        (p) =>
          p.id !== was.id &&
          !used.has(p.id) &&
          cost(p) < cost(was) &&
          haversineM(p.lonLat, was.lonLat) <= withinM,
      )
      .sort(
        (a, b) =>
          liked(b) - liked(a) || cost(a) - cost(b) || (a.id < b.id ? -1 : 1),
      )[0];

  const out: Saving[] = [];

  const beds = candidates.filter((p) => p.group === "lodging");
  const room = (p: Candidate) => roomPrice(p.category).usual;
  for (const id of new Set(plan.days.map((d) => d.stayId))) {
    const was = id ? places.get(id) : undefined;
    const now = was && instead(was, BED_WITHIN_M, beds, room);
    if (!was || !now) continue;
    const nights = plan.days.filter((d) => d.stayId === was.id).length;
    out.push({
      key: `${was.id}>${now.id}`,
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
      const now = instead(was, TABLE_WITHIN_M, tables, cost);
      if (!now) return;
      out.push({
        key: `${was.id}>${now.id}`,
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
