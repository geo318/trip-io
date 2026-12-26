# Partner links

What a trip needs that somebody else sells: insurance, a rental car, tours, mobile data. The plan
screen offers what this trip lacks, through links that pay trip-io a commission. Hotels are apart: see
`docs/hotel-prices.md`.

## Setting it up

Each link is one variable in Vercel, for Production, followed by a redeploy. One that is not set is not
offered, so they can be added one at a time.

| Variable | What | A programme that covers Georgia |
| --- | --- | --- |
| `PARTNER_INSURANCE_URL` | travel insurance | [EKTA](https://www.travelpayouts.com/en/offers/ekta-affiliate-program): 20% |
| `PARTNER_CAR_URL` | rental cars | [Localrent](https://travelpayouts.com/en/offers/localrent-affiliate-program): about €20 a customer on average, 30-day cookie |
| `PARTNER_TOURS_URL` | tours and tickets | [GetYourGuide](https://www.travelpayouts.com/en/offers/getyourguide-affiliate-program/?marker=750090): 8%, 31-day cookie |
| `PARTNER_ESIM_URL` | mobile data | [Yesim](https://travelpayouts.com/en/offers/yesim-affiliate-program): 18%, 90-day cookie. [Airalo](https://www.travelpayouts.com/en/offers/airalo-partner-program/): 12%, 30-day cookie |

Rates are the network's own, read on 2026-12-25. All four are on Travelpayouts, so one account makes
every link: Links, choose the project, paste the partner's page, Generate.

For tours, make the link to a **search page** and use the **full** link, not the short one, with
`{place}` where the town goes in the search. The code puts the town in and encodes it, also where the
network has wrapped the partner's address inside its own. A short link cannot carry a town and opens
the same page for every one.

**Before relying on it, check:**

- that EKTA's policy meets the rule below;
- how Travelpayouts pays out to Georgia. Its
  [payout page](https://support.travelpayouts.com/hc/en-us/articles/206635007-How-can-I-receive-payout-)
  says the methods depend on the country, and does not list which;
- that each programme accepts an app that plans trips.

## The insurance rule

Since 1 January 2026 visitors to Georgia must hold health and accident insurance for the whole stay, for
at least 30,000 lari, with the policy in Georgian or English
([foreign ministry](https://switzerland.mfa.gov.ge/en/news/370174-saqartveloshi-mogzaurobis-msurvelta-sakuradghebod)).
The screen says so whether or not a partner is set: it is a rule, not an offer. Some people are exempt,
such as diplomats and those covered by a treaty.

## What it does

| Thing | Offered |
| --- | --- |
| Insurance | until the first day |
| Car | until the first day, when the plan has drives and the party brings no car |
| Mobile data | until the first day |
| Tours | until the last day, for each destination still to be slept in, four at most |

The rules are in `src/domain/billing/partners.ts`. The card says that the links pay, and they carry
`rel="sponsored"`.

A press goes through `/api/trips/{id}/go/{kind}`, which adds a row to `partner_click` and sends the
traveller on. The row holds the trip, the kind and the town, and no traveller. The count is on `/admin`;
sales and commission are only in the partner's own reports.

The phone app does not have this card yet.
