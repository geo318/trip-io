import { PageColumn } from "@/features/page-column";
import { SiteFrame } from "@/features/site-frame";
import { Card } from "@/ui/card";

const bar = (className: string) => (
  <div className={`rounded-[3px] bg-track ${className}`} />
);

export default function Loading() {
  return (
    <SiteFrame active="Routes" tab="Explore">
      <PageColumn>
        <div className="flex animate-breathe flex-col gap-6" aria-busy="true">
          <div className="flex flex-col gap-3">
            {bar("h-[28px] w-[70%]")}
            {bar("h-[12px] w-full")}
            {bar("h-[12px] w-[80%]")}
          </div>
          {[0, 1, 2].map((i) => (
            <Card key={i} className="flex flex-col gap-3 p-5">
              {bar("h-[9px] w-[50px]")}
              {bar("h-[16px] w-[50%]")}
              {bar("h-[10px] w-full")}
              {bar("h-[10px] w-[85%]")}
            </Card>
          ))}
        </div>
      </PageColumn>
    </SiteFrame>
  );
}
