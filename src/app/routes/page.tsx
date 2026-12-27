import type { Metadata } from "next";
import { guides } from "@/domain/guides";
import { PageColumn } from "@/features/page-column";
import { GuideGrid } from "@/features/route-guide";
import { SiteFrame } from "@/features/site-frame";
import { RoutesHeading } from "./heading";

export const metadata: Metadata = {
  title: "Georgia itineraries: routes day by day",
  description:
    "Day-by-day routes through Georgia for independent travellers: Kazbegi, Kakheti, Svaneti, Batumi, Vardzia, Kutaisi and Tusheti, with drive times and seasons.",
  alternates: { canonical: "/routes" },
};

/** The way in to the route guides, for a visitor and for a crawler alike. */
export default function RoutesPage() {
  return (
    <SiteFrame active="Routes" tab="Explore">
      <PageColumn>
        <RoutesHeading />
        <GuideGrid guides={guides} />
      </PageColumn>
    </SiteFrame>
  );
}
