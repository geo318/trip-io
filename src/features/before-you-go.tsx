import type { Extras, PartnerKind } from "@/domain/billing/partners";
import { Card } from "@/ui/card";
import { Eyebrow, Prose } from "@/ui/text";

/** The rule itself, from the foreign ministry (docs/partner-links.md). */
const INSURANCE_RULE =
  "https://switzerland.mfa.gov.ge/en/news/370174-saqartveloshi-mogzaurobis-msurvelta-sakuradghebod";

const link =
  "inline-flex min-h-8 items-center text-small font-medium text-agent hover:underline";

/**
 * A partner's link. Through our own address so that it is counted, and marked
 * for search engines as one that pays. A plain anchor: Next would prefetch a
 * `Link`, and every prefetch would count as a press.
 */
function PartnerLink({
  tripId,
  kind,
  place,
  children,
}: {
  tripId: string;
  kind: PartnerKind;
  place?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={`/api/trips/${tripId}/go/${kind}${place ? `?place=${place}` : ""}`}
      target="_blank"
      rel="sponsored noopener"
      className={link}
    >
      {children}
    </a>
  );
}

function Row({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children?: React.ReactNode;
}) {
  return (
    <li className="flex flex-col gap-0.5 border-t border-track py-2.5">
      <span className="text-small font-medium">{title}</span>
      <span className="text-small text-ink-muted">{note}</span>
      {children ? (
        <div className="flex flex-wrap gap-x-4">{children}</div>
      ) : null}
    </li>
  );
}

/** What the trip still needs that is bought elsewhere, and who sells it. */
export function BeforeYouGo({
  tripId,
  extras,
  insured,
}: {
  tripId: string;
  extras: Extras;
  /** Whether there is a partner to buy insurance from. */
  insured: boolean;
}) {
  const { towns } = extras;
  const paid =
    (extras.insurance && insured) ||
    extras.car ||
    extras.esim ||
    towns.length > 0;
  return (
    <Card className="flex flex-col px-4 pb-1.5 pt-3.5">
      <div className="flex flex-col gap-1 pb-3">
        <Eyebrow>
          {extras.before ? "Before you go" : "While you’re there"}
        </Eyebrow>
        {paid ? (
          <Prose>
            trip-io earns a commission if you buy through the partner links
            here.
          </Prose>
        ) : null}
      </div>
      <ul className="flex flex-col">
        {extras.insurance ? (
          <Row
            title="Travel insurance"
            note="Georgia requires visitors from abroad to hold health and accident insurance for the whole stay, for at least 30,000 lari, with the policy in English or Georgian. Check that yours says so."
          >
            {insured ? (
              <PartnerLink tripId={tripId} kind="insurance">
                See a partner’s policy
              </PartnerLink>
            ) : null}
            <a
              href={INSURANCE_RULE}
              target="_blank"
              rel="noreferrer"
              className={link}
            >
              Read the rule
            </a>
          </Row>
        ) : null}
        {extras.car ? (
          <Row
            title="A car"
            note="Your plan has drives between places. Renting is one way to do them."
          >
            <PartnerLink tripId={tripId} kind="car">
              See rental cars
            </PartnerLink>
          </Row>
        ) : null}
        {towns.length > 0 ? (
          <Row
            title="Tours and tickets"
            note="Guided days and tastings near where you sleep."
          >
            {towns.map((town) => (
              <PartnerLink
                key={town.slug}
                tripId={tripId}
                kind="tours"
                place={town.slug}
              >
                {town.name}
              </PartnerLink>
            ))}
          </Row>
        ) : null}
        {extras.esim ? (
          <Row
            title="Mobile data"
            note="An eSIM set up at home works when you land, if your phone takes one."
          >
            <PartnerLink tripId={tripId} kind="esim">
              See eSIM plans
            </PartnerLink>
          </Row>
        ) : null}
      </ul>
    </Card>
  );
}
