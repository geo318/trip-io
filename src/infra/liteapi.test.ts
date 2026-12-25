import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { liteApi, toTotals } from "./liteapi.ts";

// MOCKED: replies shaped from LiteAPI's reference. `pnpm smoke:hotel-prices` is
// what checks them against the live API.

const eur = (amount: number) => ({ amount, currency: "EUR" });
const stay = {
  checkIn: "2026-09-30",
  nights: 2,
  rooms: [{ adults: 2, childAges: [8] }],
};

function answering(reply: () => Response) {
  const sent: { url: string; init: RequestInit }[] = [];
  const fetcher = (async (url: string, init: RequestInit) => {
    sent.push({ url: String(url), init });
    return reply();
  }) as unknown as typeof fetch;
  return { api: liteApi({ key: "secret", fetch: fetcher }), sent };
}

describe("liteapi totals", () => {
  test("the cheapest offer, at the price to show, with what is paid at the desk", () => {
    const totals = toTotals({
      data: [
        {
          hotelId: "lp1",
          roomTypes: [
            { offerRetailRate: eur(300), rates: [] },
            {
              offerRetailRate: eur(150),
              suggestedSellingPrice: eur(170),
              rates: [
                {
                  retailRate: {
                    taxesAndFees: [
                      { included: true, ...eur(20) },
                      { included: false, ...eur(6) },
                    ],
                  },
                },
              ],
            },
          ],
        },
      ],
    });
    assert.deepEqual([...totals], [["lp1", 176]]);
  });

  test("another currency is not taken for euros", () => {
    const roomTypes = [{ offerRetailRate: { amount: 90, currency: "USD" } }];
    assert.equal(toTotals({ data: [{ hotelId: "lp1", roomTypes }] }).size, 0);
  });
});

describe("liteapi calls", () => {
  test("a stay is asked for by its dates and its party, the key in a header", async () => {
    const { api, sent } = answering(() => Response.json({ data: [] }));
    assert.ok((await api.rates(["lp1"], stay)).ok);
    const body = JSON.parse(String(sent[0].init.body));
    assert.equal(body.checkin, "2026-09-30");
    assert.equal(body.checkout, "2026-10-02");
    assert.deepEqual(body.occupancies, [{ adults: 2, children: [8] }]);
    assert.equal(body.currency, "EUR");
    assert.ok(!sent[0].url.includes("secret"));
    assert.equal(
      (sent[0].init.headers as Record<string, string>)["X-API-Key"],
      "secret",
    );
  });

  test("no room is an answer, whichever way it is said", async () => {
    for (const reply of [
      () => new Response(null, { status: 204 }),
      () => Response.json({ error: { code: 2001, message: "none" } }),
    ]) {
      const got = await answering(reply).api.rates(["lp1"], stay);
      assert.ok(got.ok);
      assert.equal(got.totals.size, 0);
    }
  });

  test("a refusal and a shape that does not fit are failures", async () => {
    const reason = async (reply: () => Response) => {
      const got = await answering(reply).api.rates(["lp1"], stay);
      return got.ok ? "ok" : got.reason;
    };
    assert.equal(await reason(() => new Response("", { status: 401 })), "auth");
    assert.equal(
      await reason(() => new Response("", { status: 429 })),
      "rate-limited",
    );
    assert.equal(
      await reason(() => Response.json({ error: { code: 4000 } })),
      "upstream",
    );
    assert.equal(
      await reason(() => Response.json({ data: [{ hotel: 1 }] })),
      "malformed",
    );
  });

  test("hotels around a point, and never a radius it refuses", async () => {
    const { api, sent } = answering(() =>
      Response.json({
        data: [
          { id: "lp1", name: "Fabrika", latitude: 41.7, longitude: 44.8 },
          { id: "lp2", name: "Nowhere" },
        ],
      }),
    );
    const got = await api.near([44.8, 41.7], 200);
    assert.ok(got.ok);
    assert.deepEqual(got.hotels[0].lonLat, [44.8, 41.7]);
    assert.equal(got.hotels[1].lonLat, null);
    assert.equal(new URL(sent[0].url).searchParams.get("radius"), "1000");
  });

  test("a sandbox key is a test account's", () => {
    assert.equal(liteApi({ key: "sand_1" }).test, true);
    assert.equal(liteApi({ key: "prod_1" }).test, false);
    assert.equal(liteApi({ key: undefined }).configured, false);
  });
});

describe("liteapi booking", () => {
  test("opens the hosted site at the hotel, on the dates, with the party", () => {
    const api = liteApi({
      key: "secret",
      bookingSite: "https://ours.nuitee.link",
    });
    const url = new URL(api.bookingUrl("lp1", stay) ?? "");
    assert.equal(
      url.origin + url.pathname,
      "https://ours.nuitee.link/hotels/lp1",
    );
    const query = url.searchParams;
    assert.equal(query.get("checkin"), "2026-09-30");
    assert.equal(query.get("checkout"), "2026-10-02");
    assert.equal(query.get("currency"), "EUR");
    assert.deepEqual(JSON.parse(atob(query.get("occupancies") ?? "")), [
      { adults: 2, children: [8] },
    ]);
    assert.ok(!url.href.includes("secret"));
  });

  test("with no site set up nothing can be booked", () => {
    assert.equal(liteApi({ key: "secret" }).bookingUrl("lp1", stay), null);
  });
});
