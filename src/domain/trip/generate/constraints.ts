import { z } from "zod";
import { destinationSlugs, MAX_PLACES } from "../../catalogue/destinations.ts";
import { lonLat, paces } from "../document.ts";

// What the traveller asks for on /new. No IO and no Node built-ins: the browser
// imports this schema too. The warm-start cache key made from it is in
// cache-key.ts.

export const interests = ["heritage", "nature", "culture", "food"] as const;
export type Interest = (typeof interests)[number];

export const NOTES_MAX_CHARS = 500;

/** Sights a traveller may name for themselves: a few they came for, not an itinerary. */
export const MAX_NAMED_SIGHTS = 8;

/**
 * Sights a trip may insist on: those named, and those kept from the cards on
 * /new, a few for each place on the route.
 */
export const MAX_MUST_SEE = 32;

/** Sights the traveller turned down on the cards on /new; the plan never goes to them. */
export const MAX_AVOID = 64;

/**
 * A catalogue place the trip must visit, with what the screen and the
 * feasibility check need without asking the database: its name, and the
 * destination it lies in. The server loads the place again by id and trusts
 * nothing else here.
 */
export const mustSee = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1).max(120),
  place: z.enum(destinationSlugs),
});
export type MustSee = z.infer<typeof mustSee>;

/** Where trips start and finish unless the traveller says otherwise: the capital, where most of them land. */
export const DEFAULT_ENDPOINT = "tbilisi";

/**
 * When a day's plans end unless the traveller says otherwise. A day is a full
 * day: dinner included, not a morning and an early afternoon. The drive home
 * may run past it (schedule.ts says how far).
 */
export const DEFAULT_DAY_ENDS = "20:00";
/** The earliest and latest a traveller may ask their days to end. */
export const DAY_ENDS_RANGE = ["16:00", "23:00"] as const;

/** "HH:MM" on the half hour, inside DAY_ENDS_RANGE. */
export const dayEnds = z
  .string()
  .regex(/^([01]\d|2[0-3]):(00|30)$/, "expected HH:MM on the half hour")
  .refine((t) => t >= DAY_ENDS_RANGE[0] && t <= DAY_ENDS_RANGE[1], {
    message: `expected between ${DAY_ENDS_RANGE[0]} and ${DAY_ENDS_RANGE[1]}`,
  });

/**
 * Where the traveller sleeps for free: their own home, or family's, in a
 * village or town the catalogue does not hold ("my house in Amaghleba"). The
 * point is the settlement's, found by name (src/bll/home.ts); `place` is the
 * destination it lies in. Every night the trip spends in `place` is there.
 */
export const home = z.object({
  name: z.string().trim().min(1).max(80),
  lonLat,
  place: z.enum(destinationSlugs),
});
export type Home = z.infer<typeof home>;

/** What a budget may be said for, other than the whole trip and everyone on it. */
export const budgetPers = ["day", "person", "person-day"] as const;
export const budgetRate = z.object({
  eur: z.number().int().min(0).max(100_000),
  per: z.enum(budgetPers),
});
export type BudgetRate = z.infer<typeof budgetRate>;

/** A budget said by the day or by the head, for the whole trip and everyone on it. */
export const budgetOf = (rate: BudgetRate, days: number, people: number) =>
  Math.min(
    100_000,
    rate.eur *
      (rate.per === "person" ? 1 : days) *
      (rate.per === "day" ? 1 : people),
  );

export const constraints = z.object({
  startDate: z.iso.date(),
  days: z.number().int().min(1).max(21),
  /**
   * Destinations (src/domain/catalogue/destinations.ts) the trip visits, in
   * the order it visits them. Each needs a day of its own; where the trip
   * starts and finishes is `start` and `finish`.
   */
  places: z.array(z.enum(destinationSlugs)).min(1).max(MAX_PLACES),
  /**
   * Where the traveller arrives and where they leave from. Tbilisi unless they
   * say otherwise, and neither is a stop: a start or a finish that is not also
   * in `places` is a drive, not a day.
   */
  start: z.enum(destinationSlugs).default(DEFAULT_ENDPOINT),
  finish: z.enum(destinationSlugs).default(DEFAULT_ENDPOINT),
  pace: z.enum(paces),
  /** When each day's plans end ("back by six"); 20:00 unless said otherwise. */
  dayEnds: dayEnds.default(DEFAULT_DAY_ENDS),
  interests: z.array(z.enum(interests)).max(interests.length),
  party: z.object({
    adults: z.number().int().min(1).max(12),
    children: z.number().int().min(0).max(12),
  }),
  mobility: z.enum(["low", "moderate", "high"]),
  /** Excluding flights, for the whole party and the whole trip. */
  budgetEur: z.number().int().min(0).max(100_000),
  /**
   * The budget as the traveller said it, when that was not for the whole trip
   * ("€50 a day each"): `budgetEur` follows from it, and again when the days or
   * the party change.
   */
  budgetRate: budgetRate.optional(),
  /** The party drives its own car: the road costs fuel, not fares. */
  ownCar: z.boolean().default(false),
  /** Nights the party sleeps for free, with family or friends. */
  freeNights: z.number().int().min(0).max(21).default(0),
  /** The traveller's home on the route, where its nights in that place are spent. */
  home: home.nullable().default(null),
  /** Sights the plan must include, each on a day spent in its destination. */
  mustSee: z.array(mustSee).max(MAX_MUST_SEE).default([]),
  /** Catalogue places the traveller turned down: never planned, however well they fit. */
  avoid: z.array(z.uuid()).max(MAX_AVOID).default([]),
  /**
   * The traveller's wishes the fields above cannot hold ("vegetarian", "no
   * long drives"), in their own words, for the composer.
   */
  notes: z.string().max(NOTES_MAX_CHARS).default(""),
});
export type Constraints = z.infer<typeof constraints>;

/**
 * Everywhere the trip goes, in order: where it starts, the places it visits,
 * where it finishes. A place named twice running is one place, so a trip that
 * starts in Tbilisi and visits Tbilisi first does not drive from Tbilisi to
 * Tbilisi.
 */
export const routeOf = (
  c: Pick<Constraints, "start" | "places" | "finish">,
): string[] =>
  [c.start, ...c.places, c.finish].filter(
    (slug, i, all) => slug !== all[i - 1],
  );

/**
 * The trip with a sight pinned: its destination joins the route when the
 * route does not pass through it yet, and a sight pinned twice is pinned once.
 * Past MAX_NAMED_SIGHTS, or when the route has no room for another place,
 * the trip is returned as it was.
 */
export function pinSight<C extends Pick<Constraints, "places" | "mustSee">>(
  c: C,
  sight: MustSee,
): C {
  if (c.mustSee.some((s) => s.id === sight.id)) return c;
  if (c.mustSee.length >= MAX_NAMED_SIGHTS) return c;
  // A sight in the place the trip only starts or finishes in still needs a
  // day there: the start and the finish are drives, not days.
  const places = c.places.includes(sight.place)
    ? c.places
    : [...c.places, sight.place];
  if (places.length > MAX_PLACES) return c;
  return { ...c, places, mustSee: [...c.mustSee, sight] };
}

/**
 * The route with the traveller's home on it: the home's place stands in for a
 * wider one on the route that holds it (Guria, for a house in Chokhatauri, whose
 * best-rated sights are on the coast an hour away), and joins the end of the
 * route when none does. `within` are the route's places the home lies in.
 */
export function routeWithHome(
  places: readonly string[],
  at: Home,
  within: readonly string[],
): string[] {
  if (places.includes(at.place)) return [...places];
  const wider = places.findIndex((p) => within.includes(p));
  if (wider >= 0) {
    return places.map((p, i) => (i === wider ? at.place : p));
  }
  return places.length < MAX_PLACES ? [...places, at.place] : [...places];
}

/** The sights whose destination is still a day of the trip; the rest are let go. */
export const sightsOnRoute = (
  c: Pick<Constraints, "places" | "mustSee">,
): MustSee[] => c.mustSee.filter((s) => c.places.includes(s.place));

/**
 * Bumped whenever the prompt or the plan schema changes, so cached plans from
 * an older prompt are never served.
 */
export const PROMPT_VERSION = 16;
