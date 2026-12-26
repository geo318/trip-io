import { z } from "zod";
import type { EnrichFailure } from "../domain/catalogue/enrichment.ts";
import { addDays } from "../domain/trip/generate/schedule.ts";
import type { StayQuery, StayRates } from "../domain/trip/stay-rates.ts";

// Nuitée's LiteAPI (Nuitée Connect), behind the domain's StayRates port: the
// only file that knows its URL, its parameters or its response shape. The key
// rides in a header and never in a URL; errors are reduced to a reason before
// they leave this file. docs/hotel-prices.md has the terms and the choice.
//
// Booking happens on the hosted site Nuitée runs under our name: `bookingUrl`
// opens it at one hotel, for one stay. It takes the payment and looks after the
// guest; no card and no guest's name comes here.
//
// Two calls:
//   * the hotels around a point, static data, to find which one a catalogue
//     place is;
//   * the rates of up to a hundred hotels at once, for one set of dates and
//     one party. A few rates of each are asked for and the cheapest is taken.
//
// Written from the reference, which describes the fields and does not say that
// an offer's total is for the whole stay: `pnpm smoke:hotel-prices` checks that
// against the live API. A reply that does not fit is `malformed`, never a guess.

const ORIGIN = "https://api.liteapi.travel/v3.0";
const LIST_TIMEOUT_MS = 10_000;
/** How long the provider may wait on hotels, and then how long we wait on it. */
const RATES_TIMEOUT_S = 6;
const RATES_TIMEOUT_MS = 8_000;
/** The most hotels one listing returns. */
const LIST_LIMIT = 5_000;
/** The least radius a listing takes. */
const MIN_RADIUS_M = 1_000;
const HOTELS_PER_CALL = 100;
const RATES_PER_HOTEL = 5;
const CURRENCY = "EUR";
/** Some rates depend on it and a trip does not hold it; this is the provider's own default. */
const GUEST_NATIONALITY = "US";
/** What an answer with nothing in it says in `error.code`. */
const NO_AVAILABILITY = 2001;

const hotelsResponse = z.object({
  data: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        latitude: z.number().nullish(),
        longitude: z.number().nullish(),
      }),
    )
    .nullish(),
});

const money = z.object({ amount: z.number(), currency: z.string() });

const ratesResponse = z.object({
  data: z
    .array(
      z.object({
        hotelId: z.string(),
        roomTypes: z.array(
          z.object({
            offerRetailRate: money.nullish(),
            suggestedSellingPrice: money.nullish(),
            rates: z
              .array(
                z.object({
                  retailRate: z
                    .object({
                      taxesAndFees: z
                        .array(
                          z.object({
                            included: z.boolean(),
                            amount: z.number().nullish(),
                            currency: z.string().nullish(),
                          }),
                        )
                        .nullish(),
                    })
                    .nullish(),
                }),
              )
              .nullish(),
          }),
        ),
      }),
    )
    .nullish(),
});

const refusal = z.object({
  error: z.object({ code: z.number().optional() }),
});

/**
 * Each hotel's cheapest offer for the stay, in euros. The price is the one the
 * provider says to show the public, or failing that what it charges, and what
 * is left to pay at the desk is part of it. An offer in another currency is
 * passed over rather than converted.
 */
export function toTotals(body: unknown): Map<string, number> {
  const totals = new Map<string, number>();
  for (const { hotelId, roomTypes } of ratesResponse.parse(body).data ?? []) {
    for (const offer of roomTypes) {
      const price = [offer.suggestedSellingPrice, offer.offerRetailRate].find(
        (p) => p && p.currency === CURRENCY && p.amount > 0,
      );
      if (!price) continue;
      const atTheDesk = (offer.rates ?? [])
        .flatMap((r) => r.retailRate?.taxesAndFees ?? [])
        .filter((f) => !f.included && f.currency === CURRENCY)
        .reduce((sum, f) => sum + (f.amount ?? 0), 0);
      const total = price.amount + atTheDesk;
      totals.set(hotelId, Math.min(total, totals.get(hotelId) ?? total));
    }
  }
  return totals;
}

const occupancies = (stay: StayQuery) =>
  stay.rooms.map((r) => ({ adults: r.adults, children: r.childAges }));

const classify = (status: number): EnrichFailure =>
  status === 401 || status === 403
    ? "auth"
    : status === 429
      ? "rate-limited"
      : "upstream";

type Reply = { ok: true; body: unknown } | { ok: false; reason: EnrichFailure };

export function liteApi(options: {
  key: string | undefined;
  /** The hosted booking site's address. Without one nothing can be booked. */
  bookingSite?: string;
  fetch?: typeof fetch;
}): StayRates {
  const { key } = options;
  const send = options.fetch ?? fetch;

  async function call(
    path: string,
    timeoutMs: number,
    body?: unknown,
  ): Promise<Reply> {
    if (!key) return { ok: false, reason: "not-configured" };
    let res: Response;
    try {
      res = await send(`${ORIGIN}${path}`, {
        method: body === undefined ? "GET" : "POST",
        headers: {
          Accept: "application/json",
          "X-API-Key": key,
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
        // What is kept is kept on purpose, with a lifetime, in KeptRates.
        cache: "no-store",
      });
      // Nothing to return, which is an answer.
      if (res.status === 204) return { ok: true, body: {} };
      if (!res.ok) return { ok: false, reason: classify(res.status) };
    } catch (error) {
      const timedOut =
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError");
      return { ok: false, reason: timedOut ? "timeout" : "upstream" };
    }
    let answer: unknown;
    try {
      answer = await res.json();
    } catch {
      return { ok: false, reason: "malformed" };
    }
    // A refusal can come as a 200 with an `error` in it.
    const refused = refusal.safeParse(answer);
    if (refused.success) {
      return refused.data.error.code === NO_AVAILABILITY
        ? { ok: true, body: {} }
        : { ok: false, reason: "upstream" };
    }
    return { ok: true, body: answer };
  }

  return {
    provider: "liteapi",
    configured: Boolean(key),
    test: Boolean(key?.startsWith("sand_")),

    async near([lon, lat], radiusM) {
      const query = new URLSearchParams({
        countryCode: "GE",
        latitude: String(lat),
        longitude: String(lon),
        radius: String(Math.max(MIN_RADIUS_M, Math.ceil(radiusM))),
        limit: String(LIST_LIMIT),
      });
      const reply = await call(`/data/hotels?${query}`, LIST_TIMEOUT_MS);
      if (!reply.ok) return reply;
      const parsed = hotelsResponse.safeParse(reply.body);
      if (!parsed.success) return { ok: false, reason: "malformed" };
      const hotels = parsed.data.data ?? [];
      return {
        ok: true,
        complete: hotels.length < LIST_LIMIT,
        hotels: hotels.map((h) => ({
          id: h.id,
          names: [h.name],
          lonLat:
            typeof h.longitude === "number" && typeof h.latitude === "number"
              ? [h.longitude, h.latitude]
              : null,
        })),
      };
    },

    perCall: HOTELS_PER_CALL,

    async rates(ids, stay) {
      const reply = await call("/hotels/rates", RATES_TIMEOUT_MS, {
        hotelIds: ids,
        checkin: stay.checkIn,
        checkout: addDays(stay.checkIn, stay.nights),
        occupancies: occupancies(stay),
        currency: CURRENCY,
        guestNationality: GUEST_NATIONALITY,
        maxRatesPerHotel: RATES_PER_HOTEL,
        timeout: RATES_TIMEOUT_S,
      });
      if (!reply.ok) return reply;
      try {
        return { ok: true, totals: toTotals(reply.body) };
      } catch {
        return { ok: false, reason: "malformed" };
      }
    },

    bookingUrl(id, stay) {
      if (!options.bookingSite) return null;
      const url = new URL(
        `/hotels/${encodeURIComponent(id)}`,
        options.bookingSite,
      );
      url.search = new URLSearchParams({
        checkin: stay.checkIn,
        checkout: addDays(stay.checkIn, stay.nights),
        occupancies: btoa(JSON.stringify(occupancies(stay))),
        currency: CURRENCY,
        language: "en",
        // Which bookings came from a trip, in the provider's reports.
        clientReference: "trip-io",
      }).toString();
      return url.href;
    },
  };
}
