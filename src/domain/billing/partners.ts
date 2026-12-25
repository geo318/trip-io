import { destinations } from "../catalogue/destinations.ts";
import { haversineM, type LonLat } from "../geo.ts";
import { basesByNight, moneyOf } from "../trip/costs.ts";
import { dayKey, locate, type TripDoc } from "../trip/document.ts";

// What else a trip needs that somebody else sells, and the partner link that
// sells it (docs/partner-links.md). Worked out from the plan, so a traveller
// is offered what this trip lacks and nothing else: no car to somebody driving
// their own, and tours only where they sleep. Hotels are not here: a stay has
// its own price and its own way to be booked (docs/hotel-prices.md).

export const partnerKinds = ["insurance", "car", "tours", "esim"] as const;
export type PartnerKind = (typeof partnerKinds)[number];

/** Each partner's link, as the partner gave it. One that is not set is not offered. */
export type PartnerLinks = Partial<Record<PartnerKind, string>>;

/** Where a link names the town a traveller is looking in. */
const TOWN = "{place}";

/** More towns than this is a list of links, not a suggestion. */
const MAX_TOWNS = 4;

export type Extras = {
  /** Before the first day: insurance, a car and data are sorted out by then. */
  before: boolean;
  /**
   * Entry needs insurance. Said whether or not a partner sells it: it is a
   * rule, not an offer.
   */
  insurance: boolean;
  car: boolean;
  esim: boolean;
  /** The destinations slept in, to look for tours at. */
  towns: { slug: string; name: string }[];
};

function townOf(at: LonLat) {
  return destinations.reduce((best, d) =>
    haversineM(d.lonLat, at) < haversineM(best.lonLat, at) ? d : best,
  );
}

/** What to offer for this trip on this day; null once it is over, or has nothing. */
export function extrasFor(
  doc: TripDoc,
  places: ReadonlyMap<string, { lonLat: LonLat }>,
  links: PartnerLinks,
  /** A Tbilisi date, YYYY-MM-DD. */
  today: string,
): Extras | null {
  if (today > dayKey(doc.trip.endsAt)) return null;
  const before = today < dayKey(doc.trip.startsAt);

  const towns = new Map<string, string>();
  if (links.tours) {
    for (const { night, base } of basesByNight(doc)) {
      const at = night >= today && base ? locate(base.node, places) : null;
      if (!at) continue;
      const { slug, name } = townOf(at);
      towns.set(slug, name);
    }
  }
  const drives = Object.values(doc.nodes).some((n) => n.kind === "transfer");
  const extras: Extras = {
    before,
    insurance: before,
    car: before && Boolean(links.car) && drives && !moneyOf(doc.trip).ownCar,
    esim: before && Boolean(links.esim),
    towns: [...towns]
      .slice(0, MAX_TOWNS)
      .map(([slug, name]) => ({ slug, name })),
  };
  return extras.insurance || extras.towns.length > 0 ? extras : null;
}

/**
 * The address to send a traveller to. `{place}` in a query value becomes the
 * town. Affiliate networks wrap the partner's address inside their own, as a
 * query value, so a value that is itself an address is filled in the same way
 * and encoded once more.
 */
export function partnerUrl(link: string, place?: string): string {
  const url = new URL(link);
  for (const [key, value] of [...url.searchParams]) {
    if (!value.includes(TOWN) && !/%7Bplace%7D/i.test(value)) continue;
    url.searchParams.set(
      key,
      /^https?:\/\//.test(value)
        ? partnerUrl(value, place)
        : value.replaceAll(TOWN, place ?? "Georgia"),
    );
  }
  return url.href;
}
