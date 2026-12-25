// Exercises the LiteAPI adapter against the LIVE API. Run with
// `pnpm smoke:hotel-prices`. Needs LITEAPI_KEY in .env (a sandbox key will do);
// it touches no database, books nothing, and makes about a dozen calls.
//
// It answers what the reference leaves open:
//   * that replies have the shapes the adapter reads;
//   * that a price is for the whole stay and not a night: a week must cost
//     several times a night at the same hotel;
//   * how many places to sleep it lists, and prices, in each kind of town a
//     trip goes to. Few in Mestia means guesthouses there stay estimates.

import type { LonLat } from "../../src/domain/geo.ts";
import { addDays } from "../../src/domain/trip/generate/schedule.ts";
import { roomsOf } from "../../src/domain/trip/stay-rates.ts";
import { liteApi } from "../../src/infra/liteapi.ts";

const key = process.env.LITEAPI_KEY;
if (!key) {
  console.error("LITEAPI_KEY is not set: nothing to check.");
  process.exit(2);
}

const api = liteApi({ key });
let failures = 0;
const expect = (ok: boolean, what: string) => {
  console.log(`${ok ? "  ✔" : "  ✘"} ${what}`);
  if (!ok) failures++;
};

if (api.test) console.log("A sandbox key: prices may not be real.");

const towns: [string, LonLat][] = [
  ["Tbilisi", [44.8015, 41.6938]],
  ["Batumi", [41.6367, 41.6168]],
  ["Stepantsminda", [44.6433, 42.6569]],
  ["Mestia", [42.7278, 43.0458]],
  ["Sighnaghi", [45.9217, 41.6197]],
];
const checkIn = addDays(new Date().toISOString().slice(0, 10), 45);
const rooms = roomsOf({ adults: 2, children: 0 });

for (const [town, centre] of towns) {
  console.log(`\n── ${town}, ${checkIn}`);
  const found = await api.near(centre, 5_000);
  expect(found.ok, `listing answered${found.ok ? "" : ` (${found.reason})`}`);
  if (!found.ok) continue;
  const ids = found.hotels.slice(0, 50).map((h) => h.id);
  console.log(`   ${found.hotels.length} places to sleep listed`);
  if (ids.length === 0) continue;

  const night = await api.rates(ids, { checkIn, nights: 1, rooms });
  expect(night.ok, `rates answered${night.ok ? "" : ` (${night.reason})`}`);
  if (!night.ok) continue;
  const prices = [...night.totals.values()].sort((a, b) => a - b);
  console.log(
    `   ${prices.length} of ${ids.length} asked have a price` +
      (prices.length
        ? `: €${prices[0].toFixed(0)} to €${prices.at(-1)?.toFixed(0)}, middle €${prices[prices.length >> 1].toFixed(0)}`
        : ""),
  );

  if (town !== "Tbilisi") continue;
  const week = await api.rates(ids, { checkIn, nights: 7, rooms });
  const both = week.ok
    ? [...week.totals].flatMap(([id, eur]) => {
        const one = night.totals.get(id);
        return one ? [eur / one] : [];
      })
    : [];
  both.sort((a, b) => a - b);
  const ratio = both[both.length >> 1];
  expect(
    ratio !== undefined && ratio > 3,
    `a price is for the whole stay (a week is ${ratio?.toFixed(1) ?? "?"} times a night)`,
  );
}

console.log(
  failures ? `\n${failures} check(s) failed.` : "\nAll checks passed.",
);
process.exit(failures ? 1 : 0);
