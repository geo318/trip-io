import type {
  ForecastHour,
  LiveMatch,
  TripScreen,
} from "../bll/trip-screen.ts";
import type { Checkpoint, Day, Source, Trip, Waypoint } from "../data/trip.ts";
import { destination } from "../domain/catalogue/destinations.ts";
import { ownSite } from "../domain/catalogue/website.ts";
import { daySummary } from "../domain/forecast.ts";
import { haversineM, type LonLat } from "../domain/geo.ts";
import { diffDays } from "../domain/trip/diff.ts";
import {
  dayKey,
  nodeEnd,
  sortedNodes,
  type TripDoc,
  type TripNode,
} from "../domain/trip/document.ts";
import { home } from "../domain/trip/generate/constraints.ts";
import { addDays } from "../domain/trip/generate/schedule.ts";
import { at, kindLabel } from "../domain/watch/briefing.ts";
import type { DaySegment, WeatherHour, WeatherSummary } from "../ui/bars.tsx";
import type { MapStop } from "../ui/map/trip-map.tsx";

// A real trip in the shapes the screens were drawn against (src/data/trip.ts).
// The fixtures were written to mirror the schema so that this would be a swap
// of the loader: the screens keep their components, and this file is the whole
// of the difference between the canvas's Georgia trip and one out of the
// database. Pure — the clock is an argument.

const MIN = 60_000;

const weekdayShort = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tbilisi",
  weekday: "short",
});
const dayMonth = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tbilisi",
  weekday: "long",
  day: "numeric",
  month: "short",
});
const dayOnly = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tbilisi",
  day: "numeric",
});
const monthLong = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tbilisi",
  month: "long",
});
const dayMonthShort = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tbilisi",
  day: "numeric",
  month: "short",
});

/** Noon on a Tbilisi date: safe to format in any zone without slipping a day. */
const noon = (date: string) => new Date(`${date}T12:00:00+04:00`);

/** Every calendar day a trip spans, first to last, Tbilisi dates. */
export function tripDates(startsAt: string, endsAt: string): string[] {
  const first = dayKey(startsAt);
  const last = dayKey(endsAt);
  const dates: string[] = [];
  for (let d = first; d <= last && dates.length < 60; d = addDays(d, 1)) {
    dates.push(d);
  }
  return dates;
}

/** "14 – 20 September", or "28 Sep – 2 Oct" across a month. */
export function dateRange(startsAt: string, endsAt: string): string {
  const [a, b] = [noon(dayKey(startsAt)), noon(dayKey(endsAt))];
  if (monthLong.format(a) === monthLong.format(b)) {
    return `${dayOnly.format(a)} – ${dayOnly.format(b)} ${monthLong.format(b)}`;
  }
  return `${dayMonthShort.format(a)} – ${dayMonthShort.format(b)}`;
}

export function duration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h ${String(m).padStart(2, "0")}m` : `${h}h`;
}

/** "2 adults · 1 child", from the header's free-form party. */
export function partyLine(party: Record<string, unknown>): string {
  const adults = Number(party.adults ?? 1);
  const children = Number(party.children ?? 0);
  if (adults === 1 && children === 0) return "Travelling solo";
  const parts = [`${adults} adult${adults === 1 ? "" : "s"}`];
  if (children) parts.push(`${children} child${children === 1 ? "" : "ren"}`);
  return parts.join(" · ");
}

/** How long ago, in the words the watch strip uses. */
export function ago(instant: string | null, now: Date): string {
  if (!instant) return "not yet";
  const minutes = Math.round((now.getTime() - Date.parse(instant)) / MIN);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

/** Stay titles are "Check in · Rooms Kazbegi"; the base is the place. */
const baseName = (title: string) => title.replace(/^Check in · /, "");

/** What a matched event says on the stop it touches. */
function conflictLine(match: LiveMatch): string {
  const from = at(match.validFrom);
  const until = match.validTo ? `–${at(match.validTo)}` : "";
  const what = match.kind.split(".")[1]?.replace(/_/g, " ") ?? "";
  return `${kindLabel(match.kind)}${what ? ` · ${what}` : ""} ${from}${until}`;
}

/** The detectors that exist, and those the plan has not built yet. */
const LIVE_DETECTORS = [
  { prefix: "weather", name: "Weather" },
  { prefix: "road", name: "Roads on your route" },
  { prefix: "rail", name: "Trains" },
  { prefix: "event", name: "Events and street closures" },
  { prefix: "hours", name: "Places reported shut" },
  { prefix: "safety", name: "Announced demonstrations" },
] as const;
const PLANNED_DETECTORS = ["Marshrutkas and strikes"];

function sources(screen: TripScreen, now: Date): Source[] {
  const checked = screen.lastCheck ? ` · ${ago(screen.lastCheck, now)}` : "";
  return [
    ...LIVE_DETECTORS.map(({ prefix, name }): Source => {
      const hits = screen.matches.filter((m) => m.kind.startsWith(prefix));
      const stops = new Set(hits.map((m) => m.nodeId)).size;
      return hits.length
        ? {
            name,
            tone: "alert",
            status: `${stops} stop${stops === 1 ? "" : "s"} affected${checked}`,
          }
        : {
            name,
            tone: screen.watched ? "ok" : "idle",
            status: screen.watched
              ? `Nothing on your stops${checked || " yet"}`
              : screen.watch
                ? "Not watched yet"
                : "Starts when the trip has stops",
          };
    }),
    ...PLANNED_DETECTORS.map(
      (name): Source => ({ name, tone: "idle", status: "Not watched yet" }),
    ),
  ];
}

/** The detector ledger in the map's corner: live matches per family. */
export function detectorStrip(screen: TripScreen) {
  const count = (prefix: string) =>
    new Set(
      screen.matches
        .filter((m) => m.kind.startsWith(prefix))
        .map((m) => m.nodeId),
    ).size;
  const weather = count("weather");
  const roads = count("road");
  const open = screen.alerts.alerts.filter((a) => a.outcome === null).length;
  // A zero is good news only when somebody looked.
  const clear = screen.watched ? "ok" : "idle";
  return [
    { name: "Weather", tone: weather ? "alert" : clear, count: weather },
    { name: "Roads", tone: roads ? "alert" : clear, count: roads },
    { name: "Open", tone: open ? "agent" : clear, count: open },
  ] as const;
}

function daySegments(
  checkpoints: Checkpoint[],
  state: Day["state"],
): DaySegment[] {
  const segments: DaySegment[] = [];
  let cursor: number | null = null;
  for (const c of checkpoints) {
    if (!c.node) continue;
    const start = Date.parse(c.node.startsAt);
    if (cursor !== null && start - cursor > 20 * MIN) {
      segments.push({ weight: (start - cursor) / (60 * MIN), tone: "empty" });
    }
    const tone: DaySegment["tone"] = c.conflict
      ? "alert"
      : state === "today"
        ? c.state === "upcoming"
          ? "agent-soft"
          : "agent"
        : "filled";
    segments.push({ weight: Math.max(0.5, c.node.durationMin / 60), tone });
    cursor = start + c.node.durationMin * MIN;
  }
  return segments;
}

/** When a stop ends, as a Tbilisi clock time: "12:30". */
export const endClock = (
  node: Pick<TripNode, "startsAt" | "durationMin">,
): string =>
  at(
    new Date(Date.parse(node.startsAt) + node.durationMin * MIN).toISOString(),
  );

/** "11:00–12:30": a stop's whole time, for where one figure is all there is room for. */
export const timeRange = (
  node: Pick<TripNode, "startsAt" | "durationMin">,
): string => `${at(node.startsAt)}–${endClock(node)}`;

/**
 * The line under a stop: how long, and until when. A row that showed only a
 * start and a length made an overlap invisible — 11:00 for 90 minutes and the
 * next at 11:30 read as two ordinary rows — so the end is always on it.
 */
export function stopDetail(
  node: Pick<TripNode, "kind" | "startsAt" | "durationMin">,
  category?: string,
): string {
  const until = `until ${endClock(node)}`;
  if (node.kind === "stay") return "Your base tonight";
  if (node.kind === "transfer") {
    return `Drive · ${duration(node.durationMin)} · ${until}`;
  }
  return [duration(node.durationMin), until, category?.replace(/_/g, " ")]
    .filter(Boolean)
    .join(" · ");
}

/** A real trip, shaped like the fixture the screens were built against. */
export function tripModel(screen: TripScreen, now: Date = new Date()): Trip {
  const { doc } = screen;
  const today = dayKey(now);
  const conflicts = new Map<string, LiveMatch>();
  for (const m of screen.matches) {
    if (!conflicts.has(m.nodeId)) conflicts.set(m.nodeId, m);
  }

  const nodes = sortedNodes(doc.nodes);
  const dates = tripDates(doc.trip.startsAt, doc.trip.endsAt);
  let base: string | null = null;
  const prefs = doc.trip.prefs;
  // The traveller's house, where a trip that starts or ends in its place
  // starts or ends: Amaghleba on the map, not the centre of Chokhatauri.
  const house = home.safeParse(prefs.home).data;
  const endpoint = (slug: unknown): Waypoint | undefined => {
    if (house && slug === house.place) {
      return { lonLat: house.lonLat, label: house.name };
    }
    const place = typeof slug === "string" ? destination(slug) : undefined;
    return place ? { lonLat: place.lonLat, label: place.name } : undefined;
  };
  const start = endpoint(prefs.start);
  const finish = endpoint(prefs.finish);
  /** Where the day before ended: where this one's first drive starts from. */
  let previousEnd: Waypoint | undefined = start;

  const days = dates.map((date, i): Day => {
    const state: Day["state"] =
      date < today ? "past" : date === today ? "today" : "future";
    const mine = nodes.filter(({ node }) => dayKey(node.startsAt) === date);

    const checkpoints = mine.map(({ id, node }): Checkpoint => {
      const start = Date.parse(node.startsAt);
      const end = nodeEnd(node);
      const place = node.placeId ? screen.places[node.placeId] : undefined;
      const match = conflicts.get(id);
      const detail = stopDetail(node, place?.category);
      return {
        id,
        time: at(node.startsAt),
        title: node.meta.title,
        detail,
        state:
          end <= now.getTime()
            ? "done"
            : start <= now.getTime()
              ? "now"
              : "upcoming",
        indoor: node.indoor,
        conflict: match ? conflictLine(match) : undefined,
        booked: node.meta.booked,
        node: {
          kind: node.kind,
          placeId: node.placeId,
          lonLat: (screen.positions[id] as LonLat | undefined) ?? null,
          startsAt: node.startsAt,
          durationMin: node.durationMin,
          category: place?.category,
          logo:
            place && ownSite(place.website)
              ? `/api/places/${place.id}/logo`
              : undefined,
        },
      };
    });

    // A day that opens with a drive starts it from where the last one ended.
    const placed = checkpoints.filter((c) => c.node?.lonLat);
    const from = placed[0]?.node?.kind === "transfer" ? previousEnd : undefined;
    const last = placed.at(-1);
    if (last?.node?.lonLat) {
      previousEnd = { lonLat: last.node.lonLat, label: stopLabel(last.title) };
    }

    const previousBase = base;
    const stay = mine.findLast(({ node }) => node.kind === "stay");
    if (stay) base = baseName(stay.node.meta.title);
    const route =
      previousBase && base && previousBase !== base
        ? `${previousBase} → ${base}`
        : (base ?? checkpoints[0]?.title ?? "Free day");

    const visits = checkpoints
      .filter((c) => c.node?.kind === "visit")
      .map((c) => c.title);
    const conflicted = checkpoints.filter((c) => c.conflict).length;

    return {
      id: String(i + 1),
      index: i + 1,
      date,
      stamp: `D${i + 1} · ${weekdayShort.format(noon(date)).toUpperCase()} ${dayOnly.format(noon(date))}${state === "today" ? " · TODAY" : ""}`,
      title: dayMonth.format(noon(date)).replace(",", ""),
      route,
      summary: visits.slice(0, 2).join(" · ") || "Nothing planned",
      checkpoints,
      shape: daySegments(checkpoints, state),
      from,
      watch:
        state === "past"
          ? { tone: "idle", label: "Done" }
          : conflicted
            ? {
                tone: "alert",
                label: `${conflicted} to check`,
              }
            : screen.watched
              ? { tone: "ok", label: "Watching" }
              : { tone: "idle", label: "Planned" },
      state,
    };
  });

  const todayIndex = days.findIndex((d) => d.state === "today");
  const currentDay =
    todayIndex >= 0 ? todayIndex + 1 : today < dates[0] ? 1 : days.length;

  return {
    id: screen.id,
    title: doc.trip.title,
    dates: dateRange(doc.trip.startsAt, doc.trip.endsAt),
    party: partyLine(doc.trip.party),
    budget: doc.trip.budget ? `${doc.trip.budget} budget` : "No budget set",
    dayCount: days.length,
    currentDay,
    sourceCount: LIVE_DETECTORS.length,
    watched: screen.watched,
    lastCheck: ago(screen.lastCheck, now),
    days,
    sources: sources(screen, now),
    start,
    finish,
  };
}

/**
 * How much a stop matters on the map, for the one that stands for a group when
 * pins are too close to draw apart: a visit over a meal over a check-in, and a
 * long one over a short one.
 */
export function stopWeight(node: {
  kind: string;
  durationMin: number;
}): number {
  const base =
    node.kind === "visit"
      ? 50
      : node.kind === "meal"
        ? 28
        : node.kind === "stay"
          ? 22
          : 8;
  return base + Math.min(25, Math.round(node.durationMin / 8));
}

const stopLabel = (title: string) =>
  title.replace(/^(Breakfast|Lunch|Coffee|Dinner) · /, "");

/**
 * A day's stops as the map draws them, led by where its road starts from when
 * it opens with a drive: without it the first stretch, Tbilisi to Sighnaghi,
 * has nothing at one end and is not drawn.
 */
export function mapStops(day: Day): MapStop[] {
  const stops = placedStops(day);
  return day.from
    ? [
        {
          id: `from-${day.id}`,
          lonLat: day.from.lonLat,
          label: day.from.label,
          state: "done",
          origin: true,
          weight: 1,
        },
        ...stops,
      ]
    : stops;
}

/** A day's own stops, where they are. */
export const placedStops = (day: Day): MapStop[] =>
  day.checkpoints.flatMap((c) =>
    c.node?.lonLat
      ? [
          {
            id: c.id,
            lonLat: c.node.lonLat,
            label: stopLabel(c.title),
            state: c.state,
            disrupted: Boolean(c.conflict),
            kind: c.node.kind,
            category: c.node.category,
            logo: c.node.logo,
            weight: stopWeight(c.node),
          },
        ]
      : [],
  );

/**
 * The middle of a day's stops: where to ask the forecast, and where to search
 * near. Where the day's road starts from is not one of them.
 */
export function centroid(all: readonly MapStop[]): LonLat | null {
  const stops = all.filter((s) => !s.origin);
  if (stops.length === 0) return null;
  return [
    stops.reduce((sum, s) => sum + s.lonLat[0], 0) / stops.length,
    stops.reduce((sum, s) => sum + s.lonLat[1], 0) / stops.length,
  ];
}

/** Every stop of the trip, for the whole-trip map. */
export function tripStops(trip: Trip): MapStop[] {
  return trip.days.flatMap(placedStops);
}

/** Two points this close are one place on a map of a whole trip. */
const SAME_PLACE_M = 6_000;

/**
 * Where a day is spent: the bed it ends in, else the stop that matters most.
 * A day trip has no bed, and is spent where it goes.
 */
function anchorOf(day: Day): Waypoint | undefined {
  const placed = day.checkpoints.filter((c) => c.node?.lonLat);
  const bed = placed.findLast((c) => c.node?.kind === "stay");
  const main =
    bed ??
    placed.reduce<Checkpoint | undefined>(
      (best, c) =>
        !best ||
        stopWeight(c.node as NonNullable<Checkpoint["node"]>) >
          stopWeight(best.node as NonNullable<Checkpoint["node"]>)
          ? c
          : best,
      undefined,
    );
  return main?.node?.lonLat
    ? {
        lonLat: main.node.lonLat,
        label: stopLabel(main.title).replace(/^Check in · /, ""),
      }
    : undefined;
}

/**
 * The trip on one map: where it starts, where each day is spent, where it
 * finishes. Never every stop — joined across days, the road would zig-zag
 * through every lunch — and a place the trip stays in, or comes back to, is
 * one point however many days or stops it has.
 */
export function overviewStops(trip: Trip): MapStop[] {
  const points = [trip.start, ...trip.days.map(anchorOf), trip.finish].filter(
    (p): p is Waypoint => Boolean(p),
  );
  const route = points.filter(
    (p, i) =>
      i === 0 || haversineM(p.lonLat, points[i - 1].lonLat) > SAME_PLACE_M,
  );
  return route.map((p, i) => ({
    id: `overview-${i}`,
    lonLat: p.lonLat,
    label: p.label,
    state: "upcoming",
    weight: 1,
  }));
}

export type ChangeRow = { from: string; to: string };

/**
 * A patch as before-and-after rows: "16:00 Gergeti hike" → "11:30 Gergeti
 * hike". Every node the patch touched gets one row; nothing else is listed,
 * because "nothing else moved" is the promise the panel makes.
 */
export function changeRows(before: TripDoc, after: TripDoc): ChangeRow[] {
  const line = (n: { startsAt: string; meta: { title: string } }) =>
    `${at(n.startsAt)} ${n.meta.title}`;
  const seen = new Set<string>();
  const rows: ChangeRow[] = [];
  for (const { changes } of diffDays(before, after)) {
    for (const change of changes) {
      if (seen.has(change.id)) continue;
      seen.add(change.id);
      switch (change.kind) {
        case "added":
          rows.push({ from: "New", to: line(change.after) });
          break;
        case "removed":
          rows.push({ from: line(change.before), to: "Removed" });
          break;
        default:
          rows.push({ from: line(change.before), to: line(change.after) });
      }
    }
  }
  return rows;
}

/** Rain worth drawing, in mm in the hour. Below it a bar stays grey. */
const WET_MM = 0.2;
/** Less than this over the whole window is a shower, not news: no coral. */
const RAIN_WORTH_SAYING_MM = 1;
/** The rain that fills a bar: 4 mm in an hour is a downpour on a walk. */
const HEAVY_MM = 4;

const hourOf = (instant: string) => at(instant).slice(0, 2);

/**
 * The forecast as the ribbon draws it: the waking hours only (08–21), a bar
 * per hour, and a caption naming the wet window — or saying it is dry, in
 * a neutral voice, because dry is not news.
 */
export function weatherView(forecast: readonly ForecastHour[]): {
  hours: WeatherHour[];
  caption: string;
  captionTone: "alert" | "neutral";
  summary?: WeatherSummary;
} | null {
  const waking = forecast.filter((h) => {
    const hour = Number(hourOf(h.at));
    return hour >= 8 && hour <= 21;
  });
  if (waking.length < 2) return null;

  const hours = waking.map((h) => ({
    hour: hourOf(h.at),
    intensity: Math.min(1, h.precipitation / HEAVY_MM),
  }));
  const summary = daySummary(waking) ?? undefined;
  const wet = waking.filter((h) => h.precipitation >= WET_MM);
  if (wet.length) {
    const first = hourOf(wet[0].at);
    const last = Number(hourOf(wet[wet.length - 1].at)) + 1;
    const mm = wet.reduce((sum, h) => sum + h.precipitation, 0);
    const amount = `${mm.toFixed(mm < 10 ? 1 : 0)} mm`;
    return mm < RAIN_WORTH_SAYING_MM
      ? {
          hours,
          summary,
          caption: `Light showers · ${amount}`,
          captionTone: "neutral",
        }
      : {
          hours,
          summary,
          caption: `Rain ${first}:00–${String(last).padStart(2, "0")}:00 · ${amount}`,
          captionTone: "alert",
        };
  }
  return { hours, summary, caption: "Dry", captionTone: "neutral" };
}
