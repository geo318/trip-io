import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { LonLat } from "../geo.ts";
import type { TripDoc, TripNode } from "../trip/document.ts";
import { extrasFor, type PartnerLinks, partnerUrl } from "./partners.ts";

const links: PartnerLinks = {
  insurance: "https://partner.example/insurance",
  car: "https://partner.example/car",
  tours: "https://partner.example/tours?q={place}",
  esim: "https://partner.example/esim",
};

const node = (
  kind: TripNode["kind"],
  startsAt: string,
  lonLat: LonLat,
): TripNode => ({
  kind,
  placeId: null,
  lonLat,
  startsAt,
  durationMin: 60,
  indoor: true,
  meta: { title: kind, urban: false },
});

const TBILISI: LonLat = [44.801, 41.693];
const STEPANTSMINDA: LonLat = [44.64, 42.657];

const trip = (prefs: Record<string, unknown> = {}): TripDoc => ({
  trip: {
    title: "Georgia",
    startsAt: "2027-06-01T06:00:00.000Z",
    endsAt: "2027-06-04T16:00:00.000Z",
    party: { adults: 2 },
    pace: "moderate",
    budget: "€700",
    prefs,
  },
  nodes: {
    a: node("stay", "2027-06-01T10:00:00.000Z", TBILISI),
    b: node("transfer", "2027-06-02T06:00:00.000Z", STEPANTSMINDA),
    c: node("stay", "2027-06-02T10:00:00.000Z", STEPANTSMINDA),
  },
});

const none = new Map<string, { lonLat: LonLat }>();

describe("extrasFor", () => {
  test("before a trip, everything it needs, and tours where it sleeps", () => {
    assert.deepEqual(extrasFor(trip(), none, links, "2027-05-01"), {
      before: true,
      insurance: true,
      car: true,
      esim: true,
      towns: [
        { slug: "tbilisi", name: "Tbilisi" },
        { slug: "kazbegi", name: "Kazbegi" },
      ],
    });
  });

  test("no car for somebody who brings one, or for a trip with no drives", () => {
    const own = trip({ money: { ownCar: true } });
    assert.equal(extrasFor(own, none, links, "2027-05-01")?.car, false);

    const still = trip();
    delete still.nodes.b;
    assert.equal(extrasFor(still, none, links, "2027-05-01")?.car, false);
  });

  test("the insurance rule is said with no partner at all, and nothing is offered", () => {
    assert.deepEqual(extrasFor(trip(), none, {}, "2027-05-01"), {
      before: true,
      insurance: true,
      car: false,
      esim: false,
      towns: [],
    });
  });

  test("once it has begun, only tours, and only where it still sleeps", () => {
    assert.deepEqual(extrasFor(trip(), none, links, "2027-06-02"), {
      before: false,
      insurance: false,
      car: false,
      esim: false,
      towns: [{ slug: "kazbegi", name: "Kazbegi" }],
    });
    assert.equal(extrasFor(trip(), none, {}, "2027-06-02"), null);
  });

  test("nothing after it is over", () => {
    assert.equal(extrasFor(trip(), none, links, "2027-06-05"), null);
  });
});

describe("partnerUrl", () => {
  test("a link without a town is left alone", () => {
    const link = "https://tp.st/AbC123?sub_id=tripio";
    assert.equal(partnerUrl(link, "Kazbegi"), link);
  });

  test("the town goes into the partner's search", () => {
    assert.equal(
      partnerUrl(
        "https://partner.example/s?q={place}&partner_id=X",
        "Kvemo Kartli",
      ),
      "https://partner.example/s?q=Kvemo+Kartli&partner_id=X",
    );
  });

  test("a partner's address inside a network's is filled and encoded again", () => {
    for (const inner of [
      "https://partner.example/s?q={place}&lang=en",
      "https://partner.example/s?q=%7Bplace%7D&lang=en",
    ]) {
      const out = new URL(
        partnerUrl(
          `https://network.example/r?marker=1&u=${encodeURIComponent(inner)}`,
          "Kvemo Kartli",
        ),
      );
      assert.equal(out.searchParams.get("marker"), "1");
      const target = new URL(out.searchParams.get("u") ?? "");
      assert.equal(target.searchParams.get("q"), "Kvemo Kartli");
      assert.equal(target.searchParams.get("lang"), "en");
    }
  });
});
