import {
  dayKey,
  type NodeEntry,
  sortedNodes,
  type TripDoc,
  type TripHeader,
} from "./document.ts";

// What a trip costs, worked out from the plan itself: every bed, meal, ticket
// and drive in it, for the party that takes it. The catalogue holds no prices,
// so each is a usual price for that kind of place in Georgia: an estimate to
// plan by, never a quote. Worked out again from the document each time, so a
// swapped stop changes the total and nothing stored can disagree with the plan.
//
// Prices are in euros, from travellers' price guides read on 2026-12-24
// (docs/trip-costs.md has the sources), at about 3 lari to the euro. Flights
// are left out, as they are from the budget.

/** A usual price, and what it comes to for somebody who looks for the cheap one. */
export type Price = { usual: number; least: number };
const price = (usual: number, least = usual): Price => ({ usual, least });
const FREE = price(0);

/** One room for one night, for two people; a tent pitch for a campground. */
const ROOM: Record<string, Price> = {
  hotel: price(60, 40),
  resort: price(100, 60),
  lodging: price(35, 20),
  private_lodging: price(35, 20),
  bed_and_breakfast: price(35, 22),
  inn: price(35, 22),
  campground: price(16, 10),
};
const ANY_ROOM = price(45, 20);

/** Dinner for one adult. Lunch and breakfast are a share of it. */
const DINNER: Record<string, Price> = {
  restaurant: price(15, 9),
  bar: price(12, 7),
  casual_eatery: price(8, 5),
  cafe: price(8, 5),
  winery: price(20, 12),
  coffee_shop: price(4, 2),
  farmers_market: price(5, 3),
};
const ANY_DINNER = price(12, 7);
const LUNCH_SHARE = 0.75;
const BREAKFAST_SHARE = 0.5;
/** A meal the plan does not hold is still eaten: a bakery, a guesthouse table. */
const UNPLANNED_MEAL = price(4, 2);
const MEALS_A_DAY = 3;

/** To go in, for one adult. A kind not here, such as a church or a viewpoint, is free. */
const TICKET: Record<string, Price> = {
  museum: price(7, 3),
  art_gallery: price(4, 2),
  historic_site: price(3, 0),
  castle: price(3, 1),
  fort: price(2, 0),
  zoo: price(4),
  amusement_park: price(8, 4),
  theatre_venue: price(12, 6),
  music_venue: price(12, 6),
  performing_arts_venue: price(12, 6),
  garden: price(2, 0),
  hot_springs: price(15, 3),
  winery: price(10, 7),
  brewery: price(8, 5),
  distillery: price(10, 6),
};

/** Two or three people to a room, and children share their parents'. */
const ROOM_SLEEPS = 2;
/** A dorm bed: what the cheapest night costs one person. */
export const DORM_BED_EUR = 12;
/** What a child costs beside an adult, for meals, tickets and seats. */
export const CHILD_SHARE = 0.6;

/** A seat in a marshrutka: Tbilisi to Stepantsminda is 155 km and 20 lari. */
export const SEAT_EUR_PER_KM = 0.04;
/** A car with its driver: the same road from 190 lari. */
export const DRIVER_EUR_PER_KM = 0.41;
/** Fuel for one car: 8 l/100 km at about 3 lari a litre. */
export const FUEL_EUR_PER_KM = 0.09;
/** Seats in a car, for how many cars a party needs. */
export const SEATS_PER_CAR = 5;
/** Getting about where the day is spent, for one person: metro, buses, a short taxi. */
const LOCAL = price(3, 1);
/** How fast a drive in the plan goes (travel.ts), to turn its minutes back into road. */
const ROAD_KMH = 55;

export const roomPrice = (category: string | undefined): Price =>
  ROOM[category ?? ""] ?? ANY_ROOM;

export const mealPrice = (category: string | undefined, hour = 19): Price => {
  const dinner = DINNER[category ?? ""] ?? ANY_DINNER;
  const share = hour < 11 ? BREAKFAST_SHARE : hour < 17 ? LUNCH_SHARE : 1;
  return { usual: dinner.usual * share, least: dinner.least * share };
};

export const ticketPrice = (category: string | undefined): Price =>
  TICKET[category ?? ""] ?? FREE;

/** What the party brings: how many they are, and what they already have. */
export type Money = {
  /** For everyone and the whole trip, flights left out; null when none is set. */
  budgetEur: number | null;
  adults: number;
  children: number;
  ownCar: boolean;
  /** Nights slept for free with family or friends. */
  freeNights: number;
};

const count = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : fallback;

/**
 * The money side of a trip, from its header. A trip made before the header
 * held it has only the words "€700"; one whose budget is not a figure has none.
 */
export function moneyOf(
  trip: Pick<TripHeader, "party" | "prefs" | "budget">,
): Money {
  const held = (trip.prefs.money ?? {}) as Record<string, unknown>;
  const written = trip.budget.match(/^€\s?(\d[\d,]*)$/)?.[1];
  // The words are what an edit to the budget changes, so they win.
  const budget = written
    ? Number(written.replace(/,/g, ""))
    : count(held.budgetEur, 0);
  return {
    budgetEur: budget > 0 ? budget : null,
    adults: Math.max(1, count(trip.party.adults, 1)),
    children: count(trip.party.children, 0),
    ownCar: held.ownCar === true,
    freeNights: count(held.freeNights, 0),
  };
}

/**
 * How many rooms the party takes: two adults to each, and children in their
 * parents' room, two to a room beyond that.
 */
export const roomsFor = ({
  adults,
  children,
}: Pick<Money, "adults" | "children">) =>
  Math.max(
    1,
    Math.ceil(adults / ROOM_SLEEPS),
    Math.ceil((adults + children) / (ROOM_SLEEPS + 1)),
  );

/**
 * What a place really asks for a night, in euros for the whole party
 * (stay-rates.ts), or undefined when nobody has said: then it is its kind's
 * usual price.
 */
export type QuotedNight = (
  placeId: string,
  night: string,
) => number | undefined;

export const costParts = ["beds", "food", "transport", "tickets"] as const;
export type CostPart = (typeof costParts)[number];

/** How the party gets between places: the best they can pay for. */
export type Ride = "own-car" | "driver" | "seats";

export type Estimate = {
  /** The parts added up, in whole euros, for the whole party. */
  total: number;
  /** The same plan in dorms, set menus and marshrutkas. */
  least: number;
  parts: Record<CostPart, number>;
  /** The nights paid for, and how many of them are at a price really asked. */
  nights: { paid: number; quoted: number };
  /** Null when nothing is driven. */
  ride: Ride | null;
  budgetEur: number | null;
  /**
   * `tight` costs more than the budget at usual prices and less at the lowest;
   * `over` cannot be done for it even then.
   */
  standing: "unset" | "within" | "tight" | "over";
};

const nightsOf = (doc: TripDoc) => {
  const last = dayKey(doc.trip.endsAt);
  const nights: string[] = [];
  for (
    let day = dayKey(doc.trip.startsAt);
    day < last;
    day = new Date(Date.parse(`${day}T12:00:00Z`) + 86_400_000)
      .toISOString()
      .slice(0, 10)
  ) {
    nights.push(day);
  }
  return nights;
};

/**
 * Where each night of the trip is slept: at the latest check-in up to it,
 * which one check-in may cover for days. No base is a night nobody planned.
 */
export function basesByNight(
  doc: TripDoc,
): { night: string; base: NodeEntry | undefined }[] {
  const stays = sortedNodes(doc.nodes).filter(
    ({ node }) => node.kind === "stay",
  );
  return nightsOf(doc).map((night) => ({
    night,
    base: stays.findLast(({ node }) => dayKey(node.startsAt) <= night),
  }));
}

const tbilisiHour = (iso: string) =>
  new Date(Date.parse(iso) + 4 * 3_600_000).getUTCHours();

export function estimate(
  doc: TripDoc,
  /** The category of each place the plan uses. */
  categories: ReadonlyMap<string, string>,
  money: Money = moneyOf(doc.trip),
  quoted: QuotedNight = () => undefined,
): Estimate {
  const people = money.adults + money.children;
  const shares = money.adults + money.children * CHILD_SHARE;
  const nodes = sortedNodes(doc.nodes);
  const kindOf = (placeId: string | null) =>
    placeId ? categories.get(placeId) : undefined;

  const usual = { beds: 0, food: 0, transport: 0, tickets: 0 };
  const least = { ...usual };
  const add = (part: CostPart, p: Price, times: number) => {
    usual[part] += p.usual * times;
    least[part] += p.least * times;
  };

  // Beds, for the whole party: what the place asks where that is known, and
  // the usual price of its kind where it is not.
  const rooms = roomsFor(money);
  const nights = basesByNight(doc);
  const paid = nights.flatMap(({ night, base }) => {
    if (base?.node.meta.home) return [];
    const placeId = base?.node.placeId ?? null;
    const room = roomPrice(kindOf(placeId));
    const asked = placeId ? quoted(placeId, night) : undefined;
    return [
      { usual: asked ?? room.usual * rooms, least: room.least * rooms, asked },
    ];
  });
  // Nights at the traveller's own home are free nights already counted; which
  // night any others are is not known, so each paid night costs its share.
  const alsoFree = Math.max(
    0,
    money.freeNights - (nights.length - paid.length),
  );
  const paying = paid.length
    ? Math.max(0, paid.length - alsoFree) / paid.length
    : 0;
  for (const night of paid) {
    usual.beds += night.usual * paying;
    least.beds +=
      Math.min(night.usual, night.least, DORM_BED_EUR * people) * paying;
  }

  // Food and tickets, stop by stop, then the meals nobody planned.
  const days = nights.length + 1;
  const meals = nodes.filter(({ node }) => node.kind === "meal");
  for (const { node } of meals) {
    const at = mealPrice(kindOf(node.placeId), tbilisiHour(node.startsAt));
    add("food", at, shares);
  }
  add(
    "food",
    UNPLANNED_MEAL,
    Math.max(0, days * MEALS_A_DAY - meals.length) * shares,
  );
  for (const { node } of nodes) {
    if (node.kind !== "visit" || node.meta.rest) continue;
    add("tickets", ticketPrice(kindOf(node.placeId)), shares);
  }

  // The road. A driver when the budget holds one, a seat when it does not:
  // which of them a traveller takes is decided by exactly that.
  add("transport", LOCAL, days * shares);
  const km =
    (nodes
      .filter(({ node }) => node.kind === "transfer")
      .reduce((sum, { node }) => sum + node.durationMin, 0) /
      60) *
    ROAD_KMH;
  const cars = Math.ceil(people / SEATS_PER_CAR);
  const roadCost: Record<Ride, number> = {
    "own-car": km * FUEL_EUR_PER_KM * cars,
    driver: km * DRIVER_EUR_PER_KM * cars,
    seats: km * SEAT_EUR_PER_KM * people,
  };
  const sum = (parts: Record<CostPart, number>) =>
    costParts.reduce((n, part) => n + Math.round(parts[part]), 0);
  const { budgetEur } = money;
  let ride: Ride | null = null;
  if (km > 0) {
    ride = money.ownCar
      ? "own-car"
      : budgetEur === null || sum(usual) + roadCost.driver <= budgetEur
        ? "driver"
        : "seats";
    usual.transport += roadCost[ride];
    least.transport += roadCost[money.ownCar ? "own-car" : "seats"];
  }

  const total = sum(usual);
  const lowest = Math.min(total, sum(least));
  return {
    total,
    least: lowest,
    parts: {
      beds: Math.round(usual.beds),
      food: Math.round(usual.food),
      transport: Math.round(usual.transport),
      tickets: Math.round(usual.tickets),
    },
    nights: {
      paid: paid.length,
      quoted: paid.filter((n) => n.asked !== undefined).length,
    },
    ride,
    budgetEur,
    standing:
      budgetEur === null
        ? "unset"
        : total <= budgetEur
          ? "within"
          : lowest <= budgetEur
            ? "tight"
            : "over",
  };
}
