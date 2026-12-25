import type { Metadata } from "next";
import { Suspense } from "react";
import { stayQuotes } from "@/bll/stay-rates";
import { georgiaRoad, type RecordedRoad } from "@/data/georgia-road";
import { georgiaMapStops, getTrip, type Trip, todayWeather } from "@/data/trip";
import { extrasFor } from "@/domain/billing/partners";
import { plural } from "@/domain/plural";
import { estimate } from "@/domain/trip/costs";
import { dayKey } from "@/domain/trip/document";
import { quotedNights, type StayQuote } from "@/domain/trip/stay-rates";
import { BeforeYouGo } from "@/features/before-you-go";
import { BudgetCard } from "@/features/budget-card";
import { type BudgetView, budgetView } from "@/features/budget-model";
import { DayAccordion, type DayRow } from "@/features/day-accordion";
import { DayEditor } from "@/features/day-editor";
import { DayStrip } from "@/features/day-strip";
import { chipsFor } from "@/features/day-strip-model";
import { dayTiming } from "@/features/day-timing";
import { CheckpointList } from "@/features/itinerary";
import { RoutedTripMap } from "@/features/routed-trip-map";
import { forecastRibbon } from "@/features/shared-reads";
import { withStopWeather } from "@/features/stop-weather";
import { AddDayButton } from "@/features/trip-actions";
import { firstParam, worthForecasting } from "@/features/trip-links";
import {
  centroid,
  duration,
  mapStops,
  overviewStops,
  tripStops,
  weatherView,
} from "@/features/trip-model";
import { partnerLinks } from "@/server/partners";
import { stayRates } from "@/server/stay-rates";
import { Button, ButtonLink } from "@/ui/button";
import { Card } from "@/ui/card";
import { Icon } from "@/ui/icon";
import type { MapStop } from "@/ui/map/trip-map";
import { loadTrip, pickDay } from "../../load";
import { DayPanel } from "./day-panel";
import {
  type Figure,
  figures,
  STAT_LABELS,
  TOTAL_LABELS,
  WholeTripShell,
} from "./shell";

export const metadata: Metadata = { title: "The whole trip" };

/** The reference trip's figures: it has no catalogue places to be priced by. */
const fixtureBudget = budgetView({
  total: 640,
  least: 410,
  parts: { beds: 300, food: 230, transport: 80, tickets: 30 },
  nights: { paid: 5, quoted: 0 },
  ride: "seats",
  budgetEur: 700,
  standing: "within",
});

/** The trip's cost once hotels have said what they ask, in one of its two places. */
async function PricedCost({
  view,
  as,
}: {
  view: Promise<BudgetView>;
  as: "figure" | "card";
}) {
  const priced = await view;
  return as === "figure" ? priced.figure : <BudgetCard view={priced} />;
}

function WholeTrip({
  trip,
  stats,
  totals,
  stops,
  road,
  recorded,
  switcher,
  budget,
  extras,
  days,
  actions,
}: {
  trip: Trip;
  stats: Figure[];
  totals: Figure[];
  stops: MapStop[];
  /** Where the road runs through, for every day at once: not through every stop. */
  road?: MapStop[];
  /** The example's road, recorded: drawn instead of asking for one. */
  recorded?: RecordedRoad;
  switcher?: React.ReactNode;
  budget: React.ReactNode;
  extras?: React.ReactNode;
  /** The days, each opening in place. */
  days: React.ReactNode;
  actions: React.ReactNode;
}) {
  return (
    <WholeTripShell
      eyebrow={`${trip.dates} · ${plural(trip.dayCount, "day")} · ${trip.party}`}
      stats={stats}
      totals={totals}
      map={
        <RoutedTripMap
          stops={stops}
          road={road}
          routing={{ recorded }}
          className="absolute inset-0 size-full"
        />
      }
      switcher={switcher}
      budget={budget}
      extras={extras}
      days={days}
      actions={actions}
    />
  );
}

export default async function FullTripPage({
  params,
  searchParams,
}: PageProps<"/trips/[tripId]/trip">) {
  const { tripId } = await params;
  const query = await searchParams;
  const wanted = firstParam(query.day);

  const fixture = getTrip(tripId);
  if (fixture) {
    return (
      <WholeTrip
        trip={fixture}
        stats={[
          { label: "Budget", value: fixtureBudget.figure },
          { label: "Places", value: "31" },
          { label: "Changes handled", value: "6" },
        ]}
        totals={[
          { label: "Driving", value: "7h 40m total" },
          { label: "Longest day on foot", value: "Day 4 · 11 km" },
          { label: "Bookings held", value: "5" },
          { label: "Changes I proposed", value: "8 · 6 applied" },
        ]}
        stops={georgiaMapStops}
        recorded={georgiaRoad}
        budget={<BudgetCard view={fixtureBudget} />}
        days={
          <DayAccordion
            tripId={fixture.id}
            rows={fixture.days.map((day): DayRow => {
              const conflict = day.checkpoints.some((c) => c.conflict);
              return {
                day,
                // The reference trip's "today" is its third day.
                open: day.id === (!wanted || wanted === "today" ? "3" : wanted),
                panel: (
                  <DayPanel
                    weather={
                      conflict
                        ? { hours: todayWeather, caption: "Rain 15:30–19:00" }
                        : null
                    }
                    recommended={
                      conflict ? `/trips/${fixture.id}/replan` : null
                    }
                    briefingHref={
                      day.state === "today"
                        ? `/trips/${fixture.id}/briefing`
                        : null
                    }
                  >
                    <Card className="overflow-hidden">
                      <CheckpointList
                        day={day}
                        trip={fixture}
                        divided
                        linkPlaces
                      />
                    </Card>
                    <div className="flex gap-2.5 pt-1">
                      <Button className="flex-1 lg:flex-none">
                        Add a stop
                      </Button>
                      <Button className="flex-1 lg:flex-none">Reorder</Button>
                    </div>
                  </DayPanel>
                ),
              };
            })}
          />
        }
        actions={
          <>
            <Button>Add a day</Button>
            <Button>Reorder trip</Button>
            <div className="flex-1" />
            <Button variant="ghost">Export itinerary</Button>
          </>
        }
      />
    );
  }

  const { screen, trip, userId } = await loadTrip(tripId);
  const costWith = (quotes: readonly StayQuote[]) =>
    budgetView(
      estimate(
        screen.doc,
        new Map(Object.values(screen.places).map((p) => [p.id, p.category])),
        undefined,
        quotedNights(quotes),
      ),
      quotes.map((q) => ({ ...q, name: screen.places[q.placeId].name })),
    );
  // Hotels take seconds to answer the first time: the page shows the usual
  // prices at once, and the real ones take their place when they are in.
  const cost = costWith([]);
  const priced = stayQuotes(
    screen.doc,
    new Map(Object.entries(screen.places)),
    userId,
    stayRates,
  ).then(costWith);
  const nodes = Object.values(screen.doc.nodes);
  const driving = nodes
    .filter((n) => n.kind === "transfer")
    .reduce((sum, n) => sum + n.durationMin, 0);
  const busiest = trip.days.reduce(
    (best, day) => {
      const visits = day.checkpoints.filter(
        (c) => c.node?.kind === "visit",
      ).length;
      return visits > best.visits ? { index: day.index, visits } : best;
    },
    { index: 0, visits: 0 },
  );
  const places = new Set(nodes.flatMap((n) => (n.placeId ? [n.placeId] : [])))
    .size;
  const { told, applied } = screen.alerts;

  // The switcher's choice. A day named in the URL is the one the map shows and
  // the list opens; "all" is every stop and no day open; with nothing asked for,
  // the map has every stop and today's row is the one that is open.
  const everyDay = wanted === "all";
  const chosen = everyDay ? undefined : pickDay(trip, wanted);
  const focused = wanted ? chosen : undefined;
  const openDay = everyDay
    ? undefined
    : (chosen ?? trip.days[trip.currentDay - 1]);
  const stops = focused ? mapStops(focused) : tripStops(trip);
  const today = dayKey(new Date());
  const extras = extrasFor(
    screen.doc,
    new Map(Object.entries(screen.places)),
    partnerLinks,
    today,
  );
  // An open recommendation touches the days its matched stops are on.
  const recommendation = screen.alerts.alerts.find((a) => a.outcome === null);

  // What is wrong with each day's times, and the room between its stops: one
  // read of the document, for every day's panel.
  const timing = dayTiming(screen.doc, screen.places);

  const rows = await Promise.all(
    trip.days.map(async (plain): Promise<DayRow> => {
      const day = await withStopWeather(plain, today);
      const near = centroid(mapStops(day));
      const forecast =
        near && day.date && worthForecasting(day.date, today)
          ? await forecastRibbon(near, day.date)
          : null;
      const touched = new Set(day.checkpoints.map((c) => c.id));
      const conflicted = screen.matches.some((m) => touched.has(m.nodeId));
      const isOpen = day.id === openDay?.id;

      return {
        day,
        open: isOpen,
        panel: (
          <DayPanel
            weather={forecast ? weatherView(forecast) : null}
            recommended={
              recommendation && conflicted
                ? `/trips/${trip.id}/alerts/${recommendation.id}`
                : null
            }
            briefingHref={
              day.state === "today" ? `/trips/${trip.id}/briefing` : null
            }
          >
            {day.date ? (
              <DayEditor
                tripId={trip.id}
                head={screen.head}
                date={day.date}
                stops={day.checkpoints}
                near={near}
                problems={timing.problems.get(day.date) ?? []}
                gaps={Object.fromEntries(
                  day.checkpoints.flatMap((c) =>
                    timing.gaps[c.id] ? [[c.id, timing.gaps[c.id]]] : [],
                  ),
                )}
                openAdd={isOpen && firstParam(query.add) === "1"}
                initialQuery={isOpen ? firstParam(query.q) : undefined}
              />
            ) : null}
          </DayPanel>
        ),
      };
    }),
  );

  return (
    <WholeTrip
      trip={trip}
      stats={figures(STAT_LABELS, [
        <Suspense key="cost" fallback={cost.figure}>
          <PricedCost view={priced} as="figure" />
        </Suspense>,
        String(places),
        String(applied),
      ])}
      totals={figures(TOTAL_LABELS, [
        driving ? `${duration(driving)} total` : "None planned",
        busiest.visits
          ? `Day ${busiest.index} · ${busiest.visits} visits`
          : "—",
        String(nodes.length),
        told ? `${told} · ${applied} applied` : "None yet",
      ])}
      stops={stops}
      // Every day at once: the road between where they are spent, not every stop.
      road={focused ? undefined : overviewStops(trip)}
      switcher={
        trip.days.length > 1 ? (
          <DayStrip
            tripId={trip.id}
            chips={chipsFor(trip.days)}
            selected={focused?.id ?? "all"}
            page="plan"
          />
        ) : null
      }
      budget={
        <Suspense fallback={<BudgetCard view={cost} />}>
          <PricedCost view={priced} as="card" />
        </Suspense>
      }
      extras={
        extras ? (
          <BeforeYouGo
            tripId={trip.id}
            extras={extras}
            insured={Boolean(partnerLinks.insurance)}
          />
        ) : null
      }
      days={<DayAccordion tripId={trip.id} rows={rows} />}
      actions={
        <>
          <AddDayButton
            tripId={trip.id}
            head={screen.head}
            endsAt={screen.doc.trip.endsAt}
          />
          <ButtonLink href={`/trips/${trip.id}/history`}>
            <Icon name="revert" size={14} />
            Change history
          </ButtonLink>
          <div className="flex-1" />
          <a
            href={`/api/trips/${trip.id}/itinerary.ics`}
            download
            className="inline-flex h-[38px] items-center gap-2 rounded-control px-[15px] text-[13px] font-medium text-ink-muted transition-colors hover:text-ink"
          >
            <Icon name="calendar" size={14} />
            Export itinerary
          </a>
        </>
      }
    />
  );
}
