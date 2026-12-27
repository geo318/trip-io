import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  type Guide,
  guideBySlug,
  guideLength,
  guidePath,
  guides,
} from "@/domain/guides";
import { monthsInWords } from "@/domain/guides/months";
import { PageColumn } from "@/features/page-column";
import {
  GuideBeforeYouGo,
  GuideCosts,
  GuideDay,
  GuideGrid,
  GuideQuestions,
  GuideSection,
  GuideSources,
  GuideTransport,
  PlanThis,
  SeasonStrip,
} from "@/features/route-guide";
import { SiteFrame } from "@/features/site-frame";
import { appUrl } from "@/lib/app-url";
import { Card, SectionRule } from "@/ui/card";
import { Chip } from "@/ui/chip";
import { Display, Title } from "@/ui/text";

export function generateStaticParams() {
  return guides.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/routes/[slug]">): Promise<Metadata> {
  const guide = guideBySlug((await params).slug);
  if (!guide) return { title: "Not found" };
  const { title, summary: description } = guide;
  const url = guidePath(guide);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "article", title, description, url },
  };
}

/** The guide as search engines read it: a trip with its days, and where it sits. */
function StructuredData({ guide }: { guide: Guide }) {
  const base = appUrl();
  if (!base) return null;
  const at = (path: string) => new URL(path, base).href;
  const graph = [
    {
      "@type": "TouristTrip",
      name: guide.title,
      description: guide.summary,
      url: at(guidePath(guide)),
      itinerary: {
        "@type": "ItemList",
        itemListElement: guide.days.map((day, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: day.title,
        })),
      },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { name: "Routes through Georgia", path: "/routes" },
        { name: guide.title, path: guidePath(guide) },
      ].map(({ name, path }, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name,
        item: at(path),
      })),
    },
  ];
  return (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: our own words, with every "<" escaped
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": graph,
        }).replace(/</g, "\\u003c"),
      }}
    />
  );
}

/** One popular route, readable in full by anyone, with a way into the planner. */
export default async function RouteGuidePage({
  params,
}: PageProps<"/routes/[slug]">) {
  const guide = guideBySlug((await params).slug);
  if (!guide) notFound();
  // The three after it, round the end: so every guide is linked from three others.
  const at = guides.indexOf(guide);
  const others = [1, 2, 3].map((n) => guides[(at + n) % guides.length]);

  return (
    <SiteFrame active="Routes" tab="Explore">
      <StructuredData guide={guide} />
      <PageColumn>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-10">
          <article className="flex min-w-0 flex-col gap-8">
            <header className="flex flex-col gap-3">
              <Link
                href="/routes"
                className="touch-target self-start text-small font-medium text-agent"
              >
                All routes
              </Link>
              <Display className="text-[27px] lg:text-[34px]">
                {guide.title}
              </Display>
              <div className="flex flex-wrap gap-1.5">
                <Chip>{guideLength(guide)}</Chip>
                <Chip>Best {monthsInWords(guide.season.best)}</Chip>
              </div>
              {guide.intro.map((text) => (
                <p key={text} className="text-[16px] leading-[1.6]">
                  {text}
                </p>
              ))}
              <div className="lg:hidden">
                <PlanThis guide={guide} block />
              </div>
            </header>

            <GuideSection id="days" title="Day by day">
              {guide.days.map((day, i) => (
                <GuideDay key={day.title} day={day} number={i + 1} />
              ))}
            </GuideSection>

            <GuideSection id="when" title="When to go">
              <SeasonStrip {...guide.season} />
              <p className="text-[15px] leading-[1.6] text-ink-muted">
                {guide.season.text}
              </p>
            </GuideSection>

            <GuideSection id="transport" title="Getting around">
              <GuideTransport transport={guide.transport} />
            </GuideSection>

            {guide.costs.length ? (
              <GuideSection id="costs" title="What it costs">
                <GuideCosts costs={guide.costs} />
              </GuideSection>
            ) : null}

            <GuideSection id="before" title="Know before you go">
              <GuideBeforeYouGo tips={guide.tips} />
            </GuideSection>

            <GuideSection id="questions" title="Questions people ask">
              <GuideQuestions questions={guide.questions} />
            </GuideSection>

            <GuideSources {...guide} />
          </article>

          <aside className="hidden lg:block">
            <Card className="sticky top-6 flex flex-col gap-3 p-4">
              <Title as="h2">Fit it to your dates</Title>
              <p className="text-small text-ink-muted">
                Tell the planner when you are coming, your pace and your budget.
                It builds the days on a map, and planning is free.
              </p>
              <PlanThis guide={guide} block />
            </Card>
          </aside>
        </div>

        <section className="flex flex-col gap-3 pt-4">
          <SectionRule>More routes</SectionRule>
          <GuideGrid guides={others} />
        </section>
      </PageColumn>
    </SiteFrame>
  );
}
