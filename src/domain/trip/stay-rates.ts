import type {
  EnrichFailure,
  Candidate as Listing,
} from "../catalogue/enrichment.ts";
import type { LonLat } from "../geo.ts";
import {
  basesByNight,
  type Money,
  type QuotedNight,
  roomsFor,
} from "./costs.ts";
import type { TripDoc } from "./document.ts";

// What the trip's beds really cost on its dates. The catalogue holds no prices
// and a usual price knows nothing of August, so the places a trip sleeps at are
// asked for on the nights it sleeps there (src/bll/stay-rates.ts, through a
// provider in src/infra). What nobody quotes, a guesthouse with no online
// booking say, keeps its kind's usual price (costs.ts).

export type Room = { adults: number; childAges: number[] };

/** One stay, as a hotel is asked for it. */
export type StayQuery = {
  /** YYYY-MM-DD. */
  checkIn: string;
  nights: number;
  rooms: Room[];
};

export type RatesOutcome =
  /** Euros for the whole party and the whole stay, by the provider's id. One with no room is not there. */
  | { ok: true; totals: ReadonlyMap<string, number> }
  | { ok: false; reason: EnrichFailure };

/** The provider behind the port (src/infra/liteapi.ts). */
export type StayRates = {
  /** The key its identifiers are kept under. */
  provider: string;
  configured: boolean;
  /** Its answers are for trying the integration out, and may be made up. */
  test: boolean;
  /**
   * Every hotel it knows around a point, to be matched to the catalogue by
   * name and pin. `complete` is false when there were more than it returned.
   */
  near(
    centre: LonLat,
    radiusM: number,
  ): Promise<
    | { ok: true; hotels: Listing[]; complete: boolean }
    | { ok: false; reason: EnrichFailure }
  >;
  /** The most hotels one call to `rates` may ask about: a call is what is counted. */
  perCall: number;
  /** The cheapest way to put the party up in each of these, in one call. */
  rates(ids: readonly string[], stay: StayQuery): Promise<RatesOutcome>;
  /** Where a traveller books this hotel for this stay; null when nowhere is set up. */
  bookingUrl(id: string, stay: StayQuery): string | null;
};

/** Somewhere to keep prices for a few hours. Null is "no room", and is kept too. */
export type KeptRates = {
  get(keys: readonly string[]): Promise<Map<string, number | null>>;
  set(
    prices: ReadonlyMap<string, number | null>,
    ttlSeconds: number,
  ): Promise<void>;
};

/** Hotels price a child by its age, and a trip does not hold it. */
const CHILD_AGE = 8;

/** The party, shared out over its rooms. Every room has an adult in it. */
export function roomsOf(money: Pick<Money, "adults" | "children">): Room[] {
  const rooms: Room[] = Array.from(
    { length: Math.min(money.adults, roomsFor(money)) },
    () => ({ adults: 0, childAges: [] }),
  );
  for (let i = 0; i < money.adults; i++) rooms[i % rooms.length].adults++;
  // From the last room back: the first is the one with an odd adult in it.
  for (let i = 0; i < money.children; i++) {
    rooms[rooms.length - 1 - (i % rooms.length)].childAges.push(CHILD_AGE);
  }
  return rooms;
}

/** What a price is kept under: the same hotel, dates and party is the same price. */
export const rateKey = (id: string, stay: StayQuery) =>
  [
    id,
    stay.checkIn,
    stay.nights,
    stay.rooms.map((r) => [r.adults, ...r.childAges].join("-")).join("_"),
  ].join(":");

/** Nights in a row at one catalogue place. */
export type Stay = { placeId: string; checkIn: string; nights: number };

/**
 * The stays of a trip that can still be booked: the nights at each place, in
 * a row. A stay that has begun is not one, and neither is a night at home.
 */
export function staysToPrice(doc: TripDoc, today: string): Stay[] {
  const stays: Stay[] = [];
  let last: string | null = null;
  for (const { night, base } of basesByNight(doc)) {
    const placeId = base?.node.meta.home ? null : (base?.node.placeId ?? null);
    if (placeId && placeId === last) {
      stays[stays.length - 1].nights++;
    } else if (placeId) {
      stays.push({ placeId, checkIn: night, nights: 1 });
    }
    last = placeId;
  }
  return stays.filter((s) => s.checkIn >= today);
}

/** A stay and what the place asks for it, in euros for the whole party. */
export type StayQuote = Stay & {
  eur: number;
  /** From a provider's test account: shown as such, never as a real price. */
  test?: boolean;
  /** Where to book it, for this stay and party. Whoever books pays there, not here. */
  bookUrl?: string;
};

const DAY_MS = 86_400_000;

/** The quotes as the estimate asks for them: a stay's price, spread over its nights. */
export function quotedNights(quotes: readonly StayQuote[]): QuotedNight {
  return (placeId, night) => {
    const stay = quotes.find((q) => {
      const day = (Date.parse(night) - Date.parse(q.checkIn)) / DAY_MS;
      return q.placeId === placeId && day >= 0 && day < q.nights;
    });
    return stay && stay.eur / stay.nights;
  };
}
