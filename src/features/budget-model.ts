import {
  type CostPart,
  costParts,
  type Estimate,
  type Ride,
} from "../domain/trip/costs.ts";

// What the budget card says of an estimate (src/domain/trip/costs.ts): the
// figures as words, and how full the bar is. No React, so it can be tested.

export const euros = (n: number) => `€${Math.round(n).toLocaleString("en-GB")}`;

const PART: Record<CostPart, string> = {
  beds: "Places to stay",
  food: "Food",
  transport: "Getting around",
  tickets: "Tickets and tastings",
};

const RIDE: Record<Ride, string> = {
  "own-car": "Fuel for your own car, and local transport",
  driver: "A car with a driver between places",
  seats: "Marshrutka seats between places",
};

export type BudgetView = {
  /** "€640 / 700", for a figure among others. */
  figure: string;
  headline: string;
  /** What to make of it, in a sentence. */
  note: string;
  tone: "ok" | "agent" | "alert";
  /** 0 to 1, of the budget; null when there is no budget to be a share of. */
  used: number | null;
  parts: { label: string; value: string; detail?: string }[];
};

export function budgetView(e: Estimate): BudgetView {
  const { budgetEur: budget, total } = e;
  const parts = costParts.map((part) => ({
    label: PART[part],
    value: euros(e.parts[part]),
    ...(part === "transport" && e.ride ? { detail: RIDE[e.ride] } : {}),
  }));
  if (budget === null) {
    return {
      figure: `≈ ${euros(total)}`,
      headline: `About ${euros(total)}`,
      note: "An estimate for everyone, flights not included.",
      tone: "ok",
      used: null,
      parts,
    };
  }
  const note =
    e.standing === "within"
      ? `Leaves about ${euros(budget - total)} spare.`
      : e.standing === "tight"
        ? `About ${euros(total - budget)} over at usual prices. In hostels and simple eateries, by marshrutka, it comes to about ${euros(e.least)}.`
        : `More than the budget covers: even in hostels and simple eateries it comes to about ${euros(e.least)}.`;
  return {
    figure: `${euros(total)} / ${Math.round(budget).toLocaleString("en-GB")}`,
    headline: `About ${euros(total)} of ${euros(budget)}`,
    note,
    tone:
      e.standing === "within"
        ? "ok"
        : e.standing === "tight"
          ? "agent"
          : "alert",
    used: Math.min(1, total / budget),
    parts,
  };
}
