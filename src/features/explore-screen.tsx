"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { prominence } from "@/domain/catalogue/prominence";
import { dayHref } from "@/features/trip-links";
import { apiClient } from "@/lib/hono-client";
import { Button } from "@/ui/button";
import { Card, Divider, Panel } from "@/ui/card";
import { FilterChip } from "@/ui/chip";
import { cx } from "@/ui/cx";
import { Icon } from "@/ui/icon";
import { MapStyleSwitch } from "@/ui/map/map-style-switch";
import { type MapStop, TripMap } from "@/ui/map/trip-map";
import { Eyebrow, Headline, Prose, Title } from "@/ui/text";
import { attempt } from "./attempt";
import { ExploreAreaProvider } from "./explore-area";
import {
  addStep,
  currentTrips,
  GROUPS,
  groupName,
  type MyTrips,
  type TripRef,
} from "./explore-model";
import { ExploreSkeleton } from "./explore-skeleton";
import { PlaceDetail } from "./place-detail";
import { SaveToggle } from "./save-toggle";

// Explore: the catalogue searched live, on the map as it is filtered. The map
// and the list share one state, so a pin and its row are always the same
// search. Saving and adding to a trip act on the traveller's own data.

type Hit = {
  id: string;
  name: string;
  nameKa: string | null;
  category: string;
  group: string;
  tier: "curated" | "verified" | "raw";
  lonLat: [number, number];
  confidence?: number | null;
  websites?: number;
};

export type AreaChip = { slug: string; name: string; count: number };

const tierLine = {
  curated: "Checked by hand",
  verified: "Verified — name, place and a way to reach them",
  raw: "Not checked yet — you can still add it yourself",
} as const;

function AddToTrip({
  hit,
  trips,
  readTrips,
}: {
  hit: Hit;
  trips: MyTrips;
  /** Reads them again, for a tap that comes before they are known. */
  readTrips: () => Promise<MyTrips>;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const current = currentTrips(trips, today);

  const go = (trip: TripRef) =>
    router.push(dayHref(trip.id, "today", { add: true, q: hit.name }));

  const add = async () => {
    setFailed(false);
    let step = addStep(trips, today);
    if (step.go === "ask") {
      setAsking(true);
      step = addStep(await readTrips(), today);
      setAsking(false);
    }
    if (step.go === "ask") setFailed(true);
    else if (step.go === "sign-in") router.push("/sign-in?next=/explore");
    else if (step.go === "new") router.push("/new");
    else if (step.go === "trip") go(step.trip);
    else setOpen((v) => !v);
  };

  return (
    <div className="relative flex flex-col items-end gap-1">
      <Button size="sm" disabled={asking} onClick={add}>
        Add to trip
      </Button>
      {failed ? (
        <span
          role="alert"
          className="max-w-[140px] text-right text-mini text-alert"
        >
          I couldn’t read your trips. Try again.
        </span>
      ) : null}
      {open ? (
        <Card className="absolute right-0 top-9 z-30 w-[240px] overflow-hidden shadow-lifted">
          {current.map((trip, i) => (
            <div key={trip.id}>
              {i > 0 ? <Divider /> : null}
              <button
                type="button"
                onClick={() => go(trip)}
                className="w-full px-3 py-2 text-left text-small hover:bg-canvas"
              >
                {trip.title}
              </button>
            </div>
          ))}
        </Card>
      ) : null}
    </div>
  );
}

/** Rows drawn at once: the map takes thousands of pins, a list does not. */
const ROWS_MAX = 100;

function Browser({
  areas,
  total,
  query,
  setQuery,
  area,
  setArea,
  group,
  setGroup,
  listed,
  setListed,
  onOpen,
  hits,
  loading,
  failed,
  onRetry,
  saved,
  trips,
  readTrips,
  selected,
  rowRef,
}: {
  areas: AreaChip[];
  total: number;
  query: string;
  setQuery: (q: string) => void;
  area: string | null;
  setArea: (a: string | null) => void;
  group: string | null;
  setGroup: (g: string | null) => void;
  listed: boolean;
  setListed: (on: boolean) => void;
  onOpen: (id: string) => void;
  hits: Hit[];
  loading: boolean;
  /** The last search got no answer. */
  failed: boolean;
  onRetry: () => void;
  saved: Set<string>;
  trips: MyTrips;
  readTrips: () => Promise<MyTrips>;
  selected: string | null;
  rowRef: (id: string) => (el: HTMLDivElement | null) => void;
}) {
  const areaName = Object.fromEntries(areas.map((a) => [a.slug, a.name]));
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-3 px-4 pb-3">
        <label className="flex h-10 items-center gap-2.5 rounded-panel border border-hairline bg-surface-subtle px-3">
          <Icon name="search" size={16} className="text-ink-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search places, or try “monastery”"
            aria-label="Search places"
            className="h-full flex-1 bg-transparent text-small outline-none placeholder:text-ink-faint"
          />
          {query ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="text-ink-faint"
            >
              <Icon name="close" size={14} />
            </button>
          ) : null}
        </label>

        <div className="-mx-4 -my-2.5 flex gap-1.5 overflow-x-auto overflow-y-hidden px-4 py-2.5 [scrollbar-width:none]">
          <FilterChip selected={area === null} onClick={() => setArea(null)}>
            All Georgia
            <span className={area === null ? "opacity-70" : "text-ink-faint"}>
              {total.toLocaleString("en-GB")}
            </span>
          </FilterChip>
          {areas.map((a) => (
            <FilterChip
              key={a.slug}
              selected={area === a.slug}
              onClick={() => setArea(a.slug)}
            >
              {a.name}
              <span
                className={area === a.slug ? "opacity-70" : "text-ink-faint"}
              >
                {a.count.toLocaleString("en-GB")}
              </span>
            </FilterChip>
          ))}
        </div>

        <div className="-mx-4 -my-2.5 flex gap-1.5 overflow-x-auto overflow-y-hidden px-4 py-2.5 [scrollbar-width:none]">
          <FilterChip
            size="sm"
            selected={listed}
            onClick={() => setListed(!listed)}
          >
            On local sites
          </FilterChip>
          <FilterChip
            size="sm"
            selected={group === null}
            onClick={() => setGroup(null)}
          >
            Everything
          </FilterChip>
          {GROUPS.map(([g, label]) => (
            <FilterChip
              key={g}
              size="sm"
              selected={group === g}
              onClick={() => setGroup(g)}
            >
              {label}
            </FilterChip>
          ))}
        </div>
      </div>

      <Divider />

      <div
        className={cx(
          "min-h-0 flex-1 overflow-y-auto transition-opacity",
          loading && "opacity-60",
        )}
      >
        {failed ? (
          <div
            role="alert"
            className="flex flex-col items-center gap-3 px-6 py-10 text-center"
          >
            <Prose>I couldn’t load the places just now.</Prose>
            <Button size="sm" onClick={onRetry}>
              Try again
            </Button>
          </div>
        ) : hits.length === 0 && !loading ? (
          <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
            <Prose>Nothing in the catalogue matches that.</Prose>
            <span className="text-mini text-ink-faint">
              Try another name, or widen the region.
            </span>
          </div>
        ) : (
          <>
            {hits.slice(0, ROWS_MAX).map((hit, i) => (
              <div key={hit.id} ref={rowRef(hit.id)}>
                {i > 0 ? <Divider className="mx-4" /> : null}
                <div
                  className={cx(
                    "flex items-start gap-3 px-4 py-3.5",
                    selected === hit.id && "bg-agent-tint",
                  )}
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <Eyebrow>
                      {groupName[hit.group] ?? hit.group}
                      {area === null ? null : ` · ${areaName[area]}`}
                    </Eyebrow>
                    <button
                      type="button"
                      onClick={() => onOpen(hit.id)}
                      className="text-left hover:underline"
                    >
                      <Title>{hit.name}</Title>
                    </button>
                    <p className="text-mini text-ink-muted">
                      {[hit.category.replace(/_/g, " "), hit.nameKa]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <span className="flex items-center gap-1 pt-0.5 text-micro text-ink-faint">
                      {hit.tier === "raw" ? null : (
                        <Icon name="check" size={11} strokeWidth={2} />
                      )}
                      {tierLine[hit.tier]}
                    </span>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <SaveToggle
                      name={hit.name}
                      placeId={hit.id}
                      defaultSaved={saved.has(hit.id)}
                    />
                    <AddToTrip hit={hit} trips={trips} readTrips={readTrips} />
                  </div>
                </div>
              </div>
            ))}
            {hits.length > ROWS_MAX ? (
              <p className="px-4 py-4 text-center text-mini text-ink-faint">
                The first {ROWS_MAX} of {hits.length.toLocaleString("en-GB")}.
                Search or choose a region to narrow them.
              </p>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

export function ExploreScreen({
  areas,
  total,
  aside,
}: {
  areas: AreaChip[];
  total: number;
  /** What sits beside the catalogue: the roads this season, and the like. */
  aside: React.ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [area, setArea] = useState<string | null>(null);
  const [group, setGroup] = useState<string | null>(null);
  const [listed, setListed] = useState(false);
  const [opened, setOpened] = useState<string | null>(null);
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [failed, setFailed] = useState(false);
  /** Counts "Try again": the same search, asked once more. */
  const [tries, setTries] = useState(0);
  const [trips, setTrips] = useState<MyTrips>({ status: "loading" });
  const [selected, setSelected] = useState<string | null>(null);
  const rows = useRef(new Map<string, HTMLDivElement>());
  // One layout at a time: two hidden maps would be two map loads
  // (billed), and two lists would fight over which row a pin scrolls to.
  const [desktop, setDesktop] = useState<boolean | null>(null);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const update = () => setDesktop(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const readTrips = useCallback(async (): Promise<MyTrips> => {
    const mine = await attempt(async (): Promise<MyTrips> => {
      const res = await apiClient.api.trips.$get();
      // requireSession answers 401 before the typed handler is reached.
      if ((res.status as number) === 401) return { status: "signed-out" };
      if (!res.ok) return { status: "failed" };
      return { status: "ready", trips: (await res.json()).trips };
    });
    const known: MyTrips = mine ?? { status: "failed" };
    setTrips(known);
    return known;
  }, []);

  // What is the traveller's own: kept places and trips. Signed out, neither.
  // Unread, a bookmark is drawn empty and saving still works.
  useEffect(() => {
    void attempt(async () => {
      const res = await apiClient.api.saved.$get();
      if (res.ok) setSaved(new Set((await res.json()).placeIds));
    });
    void readTrips();
  }, [readTrips]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `tries` asks the same search again
  useEffect(() => {
    // One search at a time: a new filter drops the answer to the last.
    const controller = new AbortController();
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await apiClient.api.places.$get(
          {
            query: {
              q: query.trim() || undefined,
              area: (area ?? undefined) as never,
              group: (group ?? undefined) as never,
              listed: listed ? "true" : undefined,
              // Every listed place goes on the map; the list shows the first.
              limit: listed ? "5000" : "40",
            },
          },
          { init: { signal: controller.signal } },
        );
        if (!res.ok) throw new Error(String(res.status));
        const body = await res.json();
        if (controller.signal.aborted) return;
        setHits(body.places as Hit[]);
        setFailed(false);
      } catch {
        if (controller.signal.aborted) return;
        // The last search's places are not this one's: no pins, no rows.
        setHits([]);
        setFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, area, group, listed, tries]);

  const stops: MapStop[] = hits.map((h) => ({
    id: h.id,
    lonLat: h.lonLat,
    label: h.name,
    state: "upcoming",
    // When pins are too close to draw apart, the one that stands for them is
    // the place a traveller is most likely to be looking for.
    weight: prominence({
      category: h.category,
      tier: h.tier,
      confidence: h.confidence ?? null,
      websites: h.websites ?? 0,
    }),
  }));

  const open = (id: string) => {
    setSelected(id);
    setOpened(id);
  };

  // A pin: its row comes into view, and the place opens over the map.
  const select = (id: string) => {
    open(id);
    rows.current
      .get(id)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const browser = (
    <Browser
      areas={areas}
      total={total}
      query={query}
      setQuery={setQuery}
      area={area}
      setArea={setArea}
      group={group}
      setGroup={setGroup}
      listed={listed}
      setListed={setListed}
      onOpen={open}
      hits={hits}
      loading={loading}
      failed={failed}
      onRetry={() => setTries((n) => n + 1)}
      saved={saved}
      trips={trips}
      readTrips={readTrips}
      selected={selected}
      rowRef={(id) => (el) => {
        if (el) rows.current.set(id, el);
        else rows.current.delete(id);
      }}
    />
  );

  const detail = opened ? (
    <PlaceDetail
      placeId={opened}
      // Trips answer only a session, guests included.
      signedIn={
        trips.status === "ready"
          ? true
          : trips.status === "signed-out"
            ? false
            : null
      }
      onClose={() => setOpened(null)}
    />
  ) : null;

  // The cards beside the catalogue follow the region chosen in it.
  const areaChip = areas.find((a) => a.slug === area);
  const asideCards = (
    <ExploreAreaProvider
      value={areaChip ? { slug: areaChip.slug, name: areaChip.name } : null}
    >
      {aside}
    </ExploreAreaProvider>
  );

  // Until the layout is known, the same shell the page's loading state draws,
  // with the real regions and aside: nothing moves when the map arrives.
  if (desktop === null) {
    return <ExploreSkeleton areas={areas} total={total} aside={aside} />;
  }

  return desktop ? (
    /* Desktop — map canvas with floating panels. */
    <div className="relative flex-1 overflow-hidden">
      <TripMap
        stops={stops}
        selectedId={selected}
        onSelect={select}
        fitPadding={{ top: 60, right: 400, bottom: 60, left: 470 }}
        className="absolute inset-0 size-full"
      />

      <Panel className="absolute bottom-6 left-6 top-5 z-20 flex w-[420px] flex-col overflow-hidden">
        <div className="flex flex-col gap-1 px-4 pb-3 pt-4">
          <Eyebrow>Explore Georgia</Eyebrow>
          <Headline>Places I can plan with</Headline>
          <Prose>
            {total.toLocaleString("en-GB")} places across four regions, each
            checked before it can go into a plan.
          </Prose>
        </div>
        {browser}
      </Panel>

      <div className="absolute right-6 top-5 z-20 flex w-[340px] flex-col gap-3">
        {asideCards}
      </div>

      <MapStyleSwitch className="absolute bottom-[30px] right-6 z-20 w-[260px] border border-hairline-strong bg-surface shadow-panel" />
      {detail}
    </div>
  ) : (
    /* Mobile — the map as a header, the catalogue as the sheet. */
    <div className="relative flex flex-1 flex-col pb-20">
      <div className="absolute inset-x-0 top-0 h-[200px] overflow-hidden">
        <TripMap
          stops={stops}
          interactive={false}
          fitPadding={20}
          className="absolute inset-0 size-full"
        />
      </div>

      <main className="relative z-10 mt-[170px] flex flex-1 flex-col rounded-t-sheet border-t border-hairline bg-surface shadow-sheet">
        <div className="flex justify-center pb-1 pt-2">
          <span
            aria-hidden="true"
            className="h-1 w-9 rounded-full bg-control"
          />
        </div>
        <div className="flex flex-col gap-1 px-4 pb-3 pt-1">
          <Eyebrow>Explore Georgia</Eyebrow>
          <Headline>Places I can plan with</Headline>
        </div>
        {browser}
        <div className="flex flex-col gap-3 border-t border-hairline bg-canvas px-4 py-4">
          {asideCards}
        </div>
      </main>
      {detail}
    </div>
  );
}
