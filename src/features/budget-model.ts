import { plural } from "../domain/plural.ts";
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
  /** What each stay asks on the trip's dates, where somebody sells it. */
  stays: { label: string; value: string; bookUrl?: string }[];
  /** What the figures rest on, in small print. */
  basis: string;
};

/** A stay's own price, as the card lists it. */
export type StayPrice = {
  name: string;
  nights: number;
  eur: number;
  /** From the price provider's test account. */
  test?: boolean;
  bookUrl?: string;
};

const FOR_EVERYONE = "For everyone, flights not included.";

/** Said wherever something can be booked: travellers are owed it. */
const BOOKING =
  "Book opens our booking partner's site, where the final price is shown. trip.io may earn a commission.";

const basisOf = (e: Estimate, stays: readonly StayPrice[]) =>
  stays.some((s) => s.bookUrl)
    ? `${pricesFrom(e, stays)} ${BOOKING}`
    : pricesFrom(e, stays);

function pricesFrom({ nights }: Estimate, stays: readonly StayPrice[]): string {
  if (stays.some((s) => s.test)) {
    return `Hotel prices are test prices, not real ones. The rest is estimated from usual prices in Georgia. ${FOR_EVERYONE}`;
  }
  if (nights.quoted === 0) {
    return `Estimated from usual prices in Georgia, not quotes. ${FOR_EVERYONE}`;
  }
  return `Hotel prices are the cheapest found online for your dates, and change. The rest is estimated from usual prices in Georgia. ${FOR_EVERYONE}`;
}

export function budgetView(
  e: Estimate,
  prices: readonly StayPrice[] = [],
): BudgetView {
  const { budgetEur: budget, total } = e;
  const parts = costParts.map((part) => ({
    label: PART[part],
    value: euros(e.parts[part]),
    ...(part === "transport" && e.ride ? { detail: RIDE[e.ride] } : {}),
    ...(part === "beds" && e.nights.quoted > 0
      ? {
          detail:
            e.nights.quoted === e.nights.paid
              ? "At the prices below"
              : `${e.nights.quoted} of ${plural(e.nights.paid, "night")} at the prices below, the rest estimated`,
        }
      : {}),
  }));
  const stays = prices.map((s) => ({
    label: `${s.name}, ${plural(s.nights, "night")}`,
    value: euros(s.eur),
    ...(s.bookUrl ? { bookUrl: s.bookUrl } : {}),
  }));
  const basis = basisOf(e, prices);
  if (budget === null) {
    return {
      figure: `≈ ${euros(total)}`,
      headline: `About ${euros(total)}`,
      note: "An estimate for everyone, flights not included.",
      tone: "ok",
      used: null,
      parts,
      stays,
      basis,
    };
  }
  const note =
    e.standing === "within"
      ? `Leaves about ${euros(budget - total)} spare.`
      : e.standing === "tight"
        ? `About ${euros(total - budget)} over. In hostels and simple eateries, by marshrutka, it comes to about ${euros(e.least)}.`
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
    stays,
    basis,
  };
}
