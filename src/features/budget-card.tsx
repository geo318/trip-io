import type { BudgetView } from "@/features/budget-model";
import { Card } from "@/ui/card";
import { cx } from "@/ui/cx";
import { Eyebrow, Num } from "@/ui/text";

const fill = {
  ok: "bg-ok",
  agent: "bg-agent",
  alert: "bg-alert",
} as const;

/**
 * What the trip is likely to cost beside what the traveller has for it, and
 * where it goes. Worked out from the plan on screen, so a swapped stop moves it.
 */
export function BudgetCard({ view }: { view: BudgetView }) {
  return (
    <Card className="flex flex-col gap-3 px-4 py-3.5">
      <div className="flex flex-col gap-1">
        <Eyebrow>Estimated cost</Eyebrow>
        <Num className="text-[16px] font-semibold">{view.headline}</Num>
        <p className="text-small text-ink-muted">{view.note}</p>
      </div>
      {view.used === null ? null : (
        <div className="h-1.5 overflow-hidden rounded-full bg-track">
          <div
            className={cx("h-full rounded-full", fill[view.tone])}
            style={{ width: `${Math.round(view.used * 100)}%` }}
          />
        </div>
      )}
      <dl className="grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">
        {view.parts.map((part) => (
          <div key={part.label} className="flex items-start gap-3 text-small">
            <dt className="flex-1 text-ink-muted">
              {part.label}
              {part.detail ? (
                <span className="block text-mini text-ink-faint">
                  {part.detail}
                </span>
              ) : null}
            </dt>
            <dd>
              <Num className="font-semibold">{part.value}</Num>
            </dd>
          </div>
        ))}
      </dl>
      {view.stays.length === 0 ? null : (
        <dl className="flex flex-col gap-1.5 border-t border-track pt-3">
          {view.stays.map((stay, i) => (
            <div
              // The same place can be stayed at twice.
              key={`${i}-${stay.label}`}
              className="flex items-start gap-3 text-small"
            >
              <dt className="min-w-0 flex-1 text-ink-muted">{stay.label}</dt>
              <dd>
                <Num className="font-semibold">{stay.value}</Num>
              </dd>
              {stay.bookUrl ? (
                <dd>
                  <a
                    href={stay.bookUrl}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    aria-label={`Book ${stay.label}`}
                    className="font-medium text-agent hover:text-agent-hover"
                  >
                    Book
                  </a>
                </dd>
              ) : null}
            </div>
          ))}
        </dl>
      )}
      <p className="text-mini text-ink-faint">{view.basis}</p>
    </Card>
  );
}
