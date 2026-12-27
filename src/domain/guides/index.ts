import { guide as batumi } from "./batumi-and-adjara.ts";
import { guide as borjomi } from "./borjomi-and-vardzia.ts";
import { guide as week } from "./georgia-in-7-days.ts";
import type { Guide } from "./guide.ts";
import { guide as kakheti } from "./kakheti-wine-region.ts";
import { guide as kutaisi } from "./kutaisi-and-imereti.ts";
import { guide as svaneti } from "./svaneti-mestia-ushguli.ts";
import { guide as kazbegi } from "./tbilisi-to-kazbegi.ts";
import { guide as tusheti } from "./tusheti.ts";

export type { Guide, TravelMode } from "./guide.ts";

/** Every published guide, in the order the index shows them. */
export const guides: readonly Guide[] = [
  week,
  kazbegi,
  kakheti,
  svaneti,
  batumi,
  borjomi,
  kutaisi,
  tusheti,
];

export const guideBySlug = (slug: string): Guide | undefined =>
  guides.find((g) => g.slug === slug);

export const guidePath = (guide: Guide): string => `/routes/${guide.slug}`;

/** "1 day", "5 days". */
export const guideLength = ({ days }: Guide): string =>
  `${days.length} ${days.length === 1 ? "day" : "days"}`;
