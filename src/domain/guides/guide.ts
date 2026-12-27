import { z } from "zod";
import { destinationSlugs, MAX_PLACES } from "../catalogue/destinations.ts";
import { INTAKE_MAX_CHARS } from "../trip/generate/intake.ts";

// A route guide: one public page about one popular route in Georgia, for
// somebody who has never heard of this app. Every word is our own, written from
// facts whose source is named beside them. Nothing here may come from the
// listed places, the priority tours, Tripadvisor or Google: we have no
// permission to publish those (docs/route-guides.md).

/** Ids into the guide's own `sources`: where the facts in a passage come from. */
const refs = z.array(z.string()).min(1);

const month = z.number().int().min(1).max(12);

const drive = z.object({
  from: z.string().min(2).max(40),
  to: z.string().min(2).max(40),
  km: z.number().int().positive().max(500),
  /** Driving alone, on a normal day in season, without the stops. */
  minutes: z.number().int().positive().max(720),
});

const day = z.object({
  title: z.string().min(5).max(70),
  /** The day in one or two short paragraphs. */
  text: z.array(z.string().min(40).max(600)).min(1).max(2),
  /** What the day stops at, in the order it is reached. */
  stops: z
    .array(
      z.object({
        name: z.string().min(2).max(60),
        text: z.string().min(20).max(260),
      }),
    )
    .min(1)
    .max(6),
  /** None on a day that stays where it woke up. */
  drives: z.array(drive).max(4),
  /** Where the night is spent. The last day may end without one. */
  sleep: z.string().min(2).max(40).optional(),
  refs,
});

export const travelModes = [
  "car",
  "minibus",
  "train",
  "driver",
  "plane",
] as const;
export type TravelMode = (typeof travelModes)[number];

export const guideSchema = z.object({
  /** The address: /routes/<slug>. Never changed once published. */
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  title: z.string().min(20).max(65),
  /** What a search result says under the title, and the card on the index. */
  summary: z.string().min(90).max(160),
  /** Where the route goes, in order, as the planner knows the places. */
  places: z.array(z.enum(destinationSlugs)).min(1).max(MAX_PLACES),
  intro: z.array(z.string().min(60).max(600)).min(1).max(3),
  days: z.array(day).min(1).max(10),
  season: z.object({
    /** The months the route is at its best. */
    best: z.array(month).min(1),
    /** The months it cannot be done at all. */
    closed: z.array(month),
    text: z.string().min(60).max(700),
    refs,
  }),
  transport: z
    .array(
      z.object({
        mode: z.enum(travelModes),
        text: z.string().min(30).max(420),
        refs,
      }),
    )
    .min(1)
    .max(5),
  /** Prices as somebody published them: a guide to the size of a thing. */
  costs: z
    .array(
      z.object({
        what: z.string().min(3).max(70),
        price: z.string().min(2).max(40),
        refs,
      }),
    )
    .max(8),
  /** What goes wrong for people who did not know it. */
  tips: z
    .array(z.object({ text: z.string().min(30).max(320), refs }))
    .min(2)
    .max(6),
  questions: z
    .array(
      z.object({
        q: z.string().min(10).max(110).endsWith("?"),
        a: z.string().min(40).max(480),
        refs,
      }),
    )
    .min(3)
    .max(6),
  sources: z
    .array(
      z.object({
        id: z.string().regex(/^[a-z0-9-]+$/),
        title: z.string().min(3).max(140),
        url: z.url({ protocol: /^https?$/ }),
      }),
    )
    .min(4),
  /** The day the facts were last read at their sources. */
  checkedOn: z.iso.date(),
  /** What "Plan this trip" says to the planner, in the traveller's words. */
  ask: z.string().min(20).max(Math.min(INTAKE_MAX_CHARS, 200)),
});
export type Guide = z.infer<typeof guideSchema>;

/** Every passage of a guide that names its sources. */
function passages(guide: Guide): { refs: readonly string[] }[] {
  return [
    ...guide.days,
    guide.season,
    ...guide.transport,
    ...guide.costs,
    ...guide.tips,
    ...guide.questions,
  ];
}

/** What is wrong with a guide that its shape alone cannot say, in words. */
export function guideProblems(guide: Guide): string[] {
  const ids = guide.sources.map((s) => s.id);
  const used = new Set(passages(guide).flatMap((p) => p.refs));
  const open = guide.season.best.filter((m) => guide.season.closed.includes(m));
  return [
    ...ids
      .filter((id, i) => ids.indexOf(id) !== i)
      .map((id) => `two sources are called ${id}`),
    ...[...used]
      .filter((id) => !ids.includes(id))
      .map((id) => `no source is called ${id}`),
    ...ids
      .filter((id) => !used.has(id))
      .map((id) => `nothing rests on the source ${id}`),
    ...open.map((m) => `month ${m} is both best and closed`),
    ...guide.days
      .slice(0, -1)
      .flatMap((d, i) => (d.sleep ? [] : [`day ${i + 1} has no bed`])),
  ];
}
