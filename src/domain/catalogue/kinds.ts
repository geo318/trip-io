import type { Category } from "./categories.ts";

// What a sight is to somebody on holiday. The catalogue's categories are finer
// than that (a statue, a monument and a historic site are one kind of stop) and
// its groups are coarser (a cathedral and a cave town are both heritage), so
// neither says when a day has had enough of the same thing. This does.

const kinds = {
  churches: [
    "christian_place_of_worship",
    "muslim_place_of_worship",
    "jewish_place_of_worship",
  ],
  fortresses: ["castle", "fort"],
  "old streets and monuments": [
    "historic_site",
    "monument",
    "sculpture_statue",
    "public_plaza",
  ],
  "museums and galleries": ["museum", "art_gallery"],
  performances: [
    "theatre_venue",
    "music_venue",
    "performing_arts_venue",
    "cultural_center",
  ],
  "parks and gardens": ["park", "garden"],
  "mountains and trails": [
    "national_park",
    "nature_reserve",
    "recreational_trail_or_path",
    "mountain",
  ],
  "lakes, waterfalls and beaches": ["lake", "waterfall", "beach"],
  baths: ["hot_springs"],
  tastings: ["winery", "brewery", "distillery"],
  markets: ["farmers_market"],
  "days out": ["zoo", "amusement_park"],
} as const satisfies Record<string, readonly Category[]>;

export type SightKind = keyof typeof kinds;

const byCategory = new Map<string, SightKind>(
  (Object.entries(kinds) as [SightKind, readonly string[]][]).flatMap(
    ([kind, categories]) => categories.map((c) => [c, kind] as const),
  ),
);

/** The kind of sight a category is, or null for a bed, a meal or a station. */
export const sightKind = (category: string): SightKind | null =>
  byCategory.get(category) ?? null;
