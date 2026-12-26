import { insertPartnerClick } from "../dal/partner-clicks.ts";
import {
  type PartnerKind,
  type PartnerLinks,
  partnerUrl,
} from "../domain/billing/partners.ts";
import { destination } from "../domain/catalogue/destinations.ts";

export type FollowDeps = {
  links: PartnerLinks;
  record: typeof insertPartnerClick;
};

export const recordClick = insertPartnerClick;

/**
 * Where a pressed partner link goes, counted on the way. Null when no partner
 * is set for it. A count that could not be written loses a number; a traveller
 * who does not arrive loses the sale, so they are sent on either way.
 */
export async function followPartner(
  {
    tripId,
    kind,
    place,
  }: { tripId: string; kind: PartnerKind; place?: string },
  { links, record }: FollowDeps,
): Promise<string | null> {
  const link = links[kind];
  if (!link) return null;
  const town = place ? destination(place) : undefined;
  await record({ tripId, kind, place: town?.slug ?? null }).catch((error) =>
    console.error("partner click not counted", error),
  );
  return partnerUrl(link, town?.name);
}
