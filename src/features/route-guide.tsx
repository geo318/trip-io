import Link from "next/link";
import {
  type Guide,
  guideLength,
  guidePath,
  type TravelMode,
} from "@/domain/guides";
import { monthName, monthNumbers, monthsInWords } from "@/domain/guides/months";
import { ButtonLink } from "@/ui/button";
import { Card, SectionRule } from "@/ui/card";
import { Chip } from "@/ui/chip";
import { cx } from "@/ui/cx";
import { Eyebrow, Headline, Num, Title } from "@/ui/text";

// The parts of a public route guide (/routes). Everything here is drawn on the
// server from a guide's own words, and a visitor from a search result reads all
// of it without a session.

/** Reading text: a page to read is set larger than a screen to use. */
function Reading({ children }: { children: React.ReactNode }) {
  return <p className="text-[15px] leading-[1.6] text-ink-muted">{children}</p>;
}

/** A titled part of the guide, with an address of its own. */
export function GuideSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="flex scroll-mt-6 flex-col gap-3">
      <Headline>{title}</Headline>
      {children}
    </section>
  );
}

/**
 * Into the planner with the route already said. Not followed by crawlers: the
 * planner answers whoever arrives, and that is a model call each time.
 */
export function PlanThis({ guide, block }: { guide: Guide; block?: boolean }) {
  return (
    <ButtonLink
      href={`/new?q=${encodeURIComponent(guide.ask)}`}
      rel="nofollow"
      prefetch={false}
      variant="primary"
      size="lg"
      block={block}
    >
      Plan this trip
    </ButtonLink>
  );
}

/** A guide on the index, on the home page and at the foot of another guide. */
export function GuideCard({ guide }: { guide: Guide }) {
  return (
    <Link href={guidePath(guide)} className="group flex">
      <Card className="flex flex-1 flex-col gap-2 p-4 transition-colors group-hover:border-control">
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip size="sm">{guideLength(guide)}</Chip>
          <Chip size="sm">Best {monthsInWords(guide.season.best)}</Chip>
        </div>
        <Title className="group-hover:text-agent">{guide.title}</Title>
        <p className="text-small text-ink-muted">{guide.summary}</p>
      </Card>
    </Link>
  );
}

export function GuideGrid({ guides }: { guides: readonly Guide[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {guides.map((guide) => (
        <li key={guide.slug} className="flex *:flex-1">
          <GuideCard guide={guide} />
        </li>
      ))}
    </ul>
  );
}

/** The year as twelve cells: the good months, the closed ones, and the rest. */
export function SeasonStrip({
  best,
  closed,
}: Pick<Guide["season"], "best" | "closed">) {
  return (
    <div className="flex flex-col gap-2">
      <div aria-hidden="true" className="grid grid-cols-12 gap-1">
        {monthNumbers.map((month) => (
          <span
            key={month}
            className={cx(
              "flex h-8 items-center justify-center rounded-[5px] text-mini font-medium",
              best.includes(month)
                ? "bg-ok-tint text-ok"
                : closed.includes(month)
                  ? "bg-fill-strong text-ink-muted line-through"
                  : "bg-track text-ink-muted",
            )}
          >
            {monthName(month).slice(0, 1)}
            <span className="hidden sm:inline">
              {monthName(month).slice(1, 3)}
            </span>
          </span>
        ))}
      </div>
      <p className="text-small font-medium">
        Best: {monthsInWords(best)}.
        {closed.length ? ` Closed: ${monthsInWords(closed)}.` : null}
      </p>
    </div>
  );
}

/** "2 h 45", from minutes. */
const hours = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
};

export function GuideDay({
  day,
  number,
}: {
  day: Guide["days"][number];
  number: number;
}) {
  return (
    <Card className="flex flex-col gap-3 p-4 lg:p-5">
      <div className="flex flex-col gap-1">
        <Eyebrow tone="agent">Day {number}</Eyebrow>
        <Title className="text-[17px]">{day.title}</Title>
      </div>
      {day.text.map((text) => (
        <Reading key={text}>{text}</Reading>
      ))}
      <ul className="flex flex-col">
        {day.stops.map((stop) => (
          <li
            key={stop.name}
            className="flex flex-col gap-0.5 border-t border-hairline py-2.5"
          >
            <span className="text-title font-semibold">{stop.name}</span>
            <span className="text-body text-ink-muted">{stop.text}</span>
          </li>
        ))}
      </ul>
      {day.drives.length || day.sleep ? (
        <div className="flex flex-wrap gap-1.5">
          {day.drives.map((d) => (
            <Chip
              key={`${d.from} ${d.to}`}
              className="h-auto min-h-7 rounded-2xl py-1"
            >
              {d.from} to {d.to}
              <Num>
                {d.km} km · about {hours(d.minutes)}
              </Num>
            </Chip>
          ))}
          {day.sleep ? <Chip>Night in {day.sleep}</Chip> : null}
        </div>
      ) : null}
    </Card>
  );
}

const modeNames: Record<TravelMode, string> = {
  car: "By car",
  minibus: "By minibus",
  train: "By train",
  driver: "With a driver",
  plane: "By plane",
};

export function GuideTransport({ transport }: Pick<Guide, "transport">) {
  return (
    <Card className="flex flex-col px-4 lg:px-5">
      {transport.map(({ mode, text }) => (
        <div
          key={mode}
          className="flex flex-col gap-1 border-t border-hairline py-3.5 first:border-t-0"
        >
          <Title>{modeNames[mode]}</Title>
          <Reading>{text}</Reading>
        </div>
      ))}
    </Card>
  );
}

export function GuideCosts({ costs }: Pick<Guide, "costs">) {
  return (
    <Card className="flex flex-col px-4 lg:px-5">
      <dl>
        {costs.map(({ what, price }) => (
          <div
            key={what}
            className="flex items-baseline justify-between gap-4 border-t border-hairline py-2.5 text-body first:border-t-0"
          >
            <dt className="text-ink-muted">{what}</dt>
            <dd className="shrink-0 text-right font-medium">
              <Num>{price}</Num>
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

const out = "text-agent hover:underline";

/** What every visitor needs whatever the route, from official pages. */
export function GuideBeforeYouGo({ tips }: Pick<Guide, "tips">) {
  return (
    <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-ink-idle">
      {tips.map(({ text }) => (
        <li key={text}>
          <Reading>{text}</Reading>
        </li>
      ))}
      <li>
        <Reading>
          Visitors must have health and accident insurance of at least 30,000
          GEL for the whole stay, and can be asked for proof at check-in or on
          arrival.{" "}
          <a
            className={out}
            href="https://www.gov.uk/foreign-travel-advice/georgia/entry-requirements"
          >
            Entry rules on GOV.UK
          </a>
        </Reading>
      </li>
      <li>
        <Reading>
          Stay out of South Ossetia and Abkhazia, and away from the lines that
          divide them from the rest of Georgia: they are mostly unmarked, and
          crossing one can lead to arrest.{" "}
          <a
            className={out}
            href="https://www.gov.uk/foreign-travel-advice/georgia/regional-risks"
          >
            Regional risks on GOV.UK
          </a>
        </Reading>
      </li>
    </ul>
  );
}

export function GuideQuestions({ questions }: Pick<Guide, "questions">) {
  return (
    <Card className="flex flex-col px-4 lg:px-5">
      {questions.map(({ q, a }) => (
        <div
          key={q}
          className="flex flex-col gap-1 border-t border-hairline py-3.5 first:border-t-0"
        >
          <Title>{q}</Title>
          <Reading>{a}</Reading>
        </div>
      ))}
    </Card>
  );
}

export function GuideSources({
  sources,
  checkedOn,
}: Pick<Guide, "sources" | "checkedOn">) {
  const date = new Date(checkedOn).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return (
    <section id="sources" className="flex flex-col gap-3">
      <SectionRule>Sources</SectionRule>
      <p className="text-small text-ink-muted">
        We wrote this guide from the pages below and last read them on{" "}
        <time dateTime={checkedOn}>{date}</time>. Fares, timetables and roads
        change, so check before you set off.
      </p>
      <ul className="grid gap-x-6 gap-y-1 lg:grid-cols-2">
        {sources.map(({ id, title, url }) => (
          <li key={id} className="text-small">
            <a className={out} href={url} rel="noopener">
              {title}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
