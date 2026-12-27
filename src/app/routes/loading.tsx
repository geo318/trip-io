import { PageColumn } from "@/features/page-column";
import { SiteFrame } from "@/features/site-frame";
import { Card } from "@/ui/card";
import { RoutesHeading } from "./heading";

const bar = (className: string) => (
  <div className={`rounded-[3px] bg-track ${className}`} />
);

export default function Loading() {
  return (
    <SiteFrame active="Routes" tab="Explore">
      <PageColumn>
        <RoutesHeading />
        <div
          className="grid animate-breathe gap-3 sm:grid-cols-2 lg:grid-cols-3"
          aria-busy="true"
        >
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Card key={i} className="flex flex-col gap-3 p-4">
              {bar("h-6 w-[60%]")}
              {bar("h-[14px] w-[90%]")}
              {bar("h-[10px] w-full")}
              {bar("h-[10px] w-[70%]")}
            </Card>
          ))}
        </div>
      </PageColumn>
    </SiteFrame>
  );
}
