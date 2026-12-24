import { z } from "zod";
import type { Category } from "../../catalogue/categories.ts";
import { destinationSlugs } from "../../catalogue/destinations.ts";
import { sightKind } from "../../catalogue/kinds.ts";
import { type Fame, popularity } from "../../catalogue/popularity.ts";
import { interests as allInterests, type Interest } from "./constraints.ts";
import { sightCategories } from "./intake.ts";
import type { Sketch } from "./sketch.ts";

// The cards on /new, between the conversation and the build: for each place
// on the route, the sights of what the traveller enjoys that travellers know
// it for, best known first. Each card is kept, or shuffled for another; the
// ones kept are what the trip goes to see (they become must-sees), the ones
// turned down are never planned (constraints.avoid). No IO: the browser deals
// and shuffles from the pool the server sends once.

/** A sight a card can show. */
export const highlight = z.object({
  id: z.uuid(),
  name: z.string(),
  category: z.string(),
  /** The destination it is shown for. */
  place: z.enum(destinationSlugs),
  interest: z.enum(allInterests),
  rating: z
    .object({
      value: z.number(),
      count: z.number(),
      rank: z.object({ rank: z.number(), of: z.number() }).optional(),
    })
    .optional(),
  /** How well known it is (popularity.ts); the pool is ordered by it. */
  score: z.number(),
});
export type Highlight = z.infer<typeof highlight>;

/** For one place on the route: the cards to show, and the sights to shuffle in. */
export const placeHighlights = z.object({
  place: z.enum(destinationSlugs),
  /** How many cards to show at once. */
  count: z.number().int().min(0),
  /** Best known first. */
  pool: z.array(highlight),
});
export type PlaceHighlights = z.infer<typeof placeHighlights>;

/** Cards for a full day in a place: the planner fills the rest of the day around them. */
export const HIGHLIGHTS_PER_DAY = 2;
/** However long the stay, more than this is choosing the itinerary card by card. */
export const MAX_HIGHLIGHTS_PER_PLACE = 6;
/** Sights per place the server sends: the cards shown and what shuffling deals in. */
export const HIGHLIGHT_POOL = 12;
/** A day with this much driving has room for one sight, not two. */
const DRIVING_DAY_MIN = 4 * 60;

/** This share of the best-known sight's score is well known too, for variety's sake. */
const NEAR_AS_KNOWN = 0.5;

/** The interests the cards are of: the ones chosen, or all of them when none were. */
const wanted = (chosen: readonly Interest[]): readonly Interest[] =>
  chosen.length ? chosen : allInterests;

/** What a card may be of: the sights worth going to for each interest chosen. */
export function highlightCategories(chosen: readonly Interest[]): Category[] {
  return [...new Set(wanted(chosen).flatMap((i) => sightCategories[i]))];
}

/** The interest a sight is shown under: the first chosen one it is for. */
export function interestOf(
  category: string,
  chosen: readonly Interest[],
): Interest | null {
  return (
    wanted(chosen).find((i) =>
      (sightCategories[i] as readonly string[]).includes(category),
    ) ?? null
  );
}

/**
 * How many cards a place gets: two for each day spent there, one for a day
 * mostly on the road, at least one and at most MAX_HIGHLIGHTS_PER_PLACE.
 */
export function highlightCount(sketch: Sketch, place: string): number {
  const days = sketch.days.filter((d) => d.place === place);
  const cards = days.reduce((n, d) => {
    const driving = d.drives.reduce((m, l) => m + l.minutes, 0);
    return n + (driving >= DRIVING_DAY_MIN ? 1 : HIGHLIGHTS_PER_DAY);
  }, 0);
  return Math.max(1, Math.min(MAX_HIGHLIGHTS_PER_PLACE, cards));
}

/** A place's sights as cards, best known first, ties by name, each name once. */
export function rankHighlights(
  sights: readonly (Omit<Highlight, "score" | "interest"> & Fame)[],
  chosen: readonly Interest[],
  limit = HIGHLIGHT_POOL,
): Highlight[] {
  return (
    sights
      .flatMap((s) => {
        const interest = interestOf(s.category, chosen);
        if (!interest) return [];
        return [
          {
            id: s.id,
            name: s.name,
            category: s.category,
            place: s.place,
            interest,
            ...(s.rating ? { rating: s.rating } : {}),
            score: popularity(s),
          },
        ];
      })
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
      // The catalogue holds some sights twice; a card shows each once.
      .filter(
        (h, i, all) =>
          all.findIndex(
            (o) => o.name.toLowerCase() === h.name.toLowerCase(),
          ) === i,
      )
      .slice(0, limit)
  );
}

/**
 * The first cards of a place: the best known, taken in turn from each
 * interest, so a traveller who chose heritage and nature sees both, not six
 * churches because churches rate well. Within an interest, a kind of sight not
 * dealt yet comes first, for the same reason: the cards kept are what the trip
 * goes to see, whatever the planner would have mixed.
 */
export function dealHighlights(
  pool: readonly Highlight[],
  count: number,
): Highlight[] {
  const queues = new Map<Interest, Highlight[]>();
  for (const h of pool)
    queues.set(h.interest, [...(queues.get(h.interest) ?? []), h]);
  const dealt: Highlight[] = [];
  const ofKind = (h: Highlight) =>
    dealt.filter((d) => sightKind(d.category) === sightKind(h.category)).length;
  /**
   * The best known of the kinds dealt least; the queue is best known first.
   * Only among sights near as well known as the best left: a statue nobody
   * mentions does not go before a cathedral for being a statue.
   */
  const next = (queue: Highlight[]) => {
    const worthIt = queue.filter(
      (h) => h.score >= queue[0].score * NEAR_AS_KNOWN,
    );
    const fewest = Math.min(...worthIt.map(ofKind));
    const i = queue.findIndex(
      (h) => worthIt.includes(h) && ofKind(h) === fewest,
    );
    return i < 0 ? undefined : queue.splice(i, 1)[0];
  };
  while (dealt.length < count) {
    const round = [...queues.values()]
      .map(next)
      .filter((h): h is Highlight => !!h)
      .sort((a, b) => b.score - a.score);
    if (round.length === 0) break;
    dealt.push(...round.slice(0, count - dealt.length));
  }
  return dealt;
}

/**
 * The card a shuffle deals in place of one: the best known of the pool not
 * shown and not turned down, of the same interest when there is one, or null
 * when the pool is spent.
 */
export function nextHighlight(
  pool: readonly Highlight[],
  taken: ReadonlySet<string>,
  interest: Interest,
): Highlight | null {
  const left = pool.filter((h) => !taken.has(h.id));
  return left.find((h) => h.interest === interest) ?? left[0] ?? null;
}
