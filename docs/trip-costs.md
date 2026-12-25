# Trip costs

Every plan is priced from what is in it: its beds, meals, tickets and the road between. The catalogue
holds no prices, so each is a **usual price for that kind of place**, an estimate and never a quote.
Beds are the exception where a hotel can be asked: see `docs/hotel-prices.md`.
The table is `src/domain/trip/costs.ts`; change it there.

The estimate is worked out again whenever a trip is read. Nothing stores it but hotels' own prices, for a few hours, so a swapped stop changes
it at once. What a trip needs to be priced (budget, party, own car, free nights) is in `prefs.money` on
its header; a trip made before that is priced from its party and its written budget.

## Where the prices come from

Read on **2026-12-24**, at about 3 lari to the euro (1 EUR was 2.969 GEL):

- [Wander-Lush, Georgia travel budget and costs](https://wander-lush.org/georgia-travel-budget-costs/)
- [Sakhva Travel, Tbilisi prices 2026](https://sakhva-travel.com/en/blog/tbilisi-prices-2026/)
- [Wander-Lush, Tbilisi to Kazbegi](https://wander-lush.org/tbilisi-to-kazbegi/): 20 lari a marshrutka
  seat, from 190 lari a private car
- [Wise, EUR to GEL](https://wise.com/eu/currency-converter/eur-to-gel-rate)

The guides give ranges, not one figure per kind of place. The figures in the table are our reading of
those ranges, and the ones they do not cover (child share, breakfast and lunch as a share of dinner)
are assumptions.

## What it does

| Where | What |
| --- | --- |
| The planner | swaps in cheaper beds, then cheaper tables, until the plan fits; never drops a sight for money |
| The model | is told the budget as an allowance per person a day, with rough prices for candidates |
| The trip screen | shows the total against the budget, by beds, food, getting around and tickets |

A budget no plan can meet still gets a trip, and the screen says how far over it is.

A budget said by the day or by the head ("50 a day each") is turned into a total for the trip, and
follows the days and the party until the traveller names a new total.
