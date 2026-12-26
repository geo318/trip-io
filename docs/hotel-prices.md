# Hotel prices

What hotels really ask on a trip's dates, for its party, from **LiteAPI** (Nuitée, also sold as Nuitée
Connect; <https://docs.nuitee.com>). Without a key, or for a place nobody sells online, a bed costs the
usual price of its kind (`docs/trip-costs.md`), as before.

`pnpm smoke:hotel-prices` passed against the sandbox on 2026-12-25: the replies have the shapes the
adapter reads, and a price is for the whole stay. Whether sandbox prices are the real ones is unknown.

## How much of Georgia it covers

One night on 12 July 2027 for two, within 5 km, sandbox, asked 2026-12-25. Up to the first 300 listed;
the ones with prices come first in the listing.

| Town | Listed | Asked | With a price |
| --- | --- | --- | --- |
| Tbilisi | 3,871 | 300 | 143 |
| Batumi | 2,168 | 300 | 37 |
| Mestia | 234 | 234 | 7 |
| Stepantsminda | 317 | 300 | 5 |
| Sighnaghi | 89 | 89 | 3 |

So most mountain and wine-country beds stay at their usual price.

## Setting it up

1. Sign up at Nuitée and copy an API key. A sandbox key starts `sand_`, is free, and takes 5 requests
   a second. A production key needs a payment card on the account.
2. `LITEAPI_KEY` in `.env` and in Vercel.
3. `LITEAPI_BOOKING_SITE`, the address of the account's hosted site, for Book buttons. Its mode has to
   match the key's: a live key with a site still in sandbox mode would send people to test bookings.
4. `pnpm smoke:hotel-prices`. It checks the replies' shapes, that a price is for the whole stay, and
   how many places it covers in Tbilisi, Batumi, Stepantsminda, Mestia and Sighnaghi.

With a sandbox key the cost card says its hotel prices are **test prices**: we do not know that they
are real. The planner and questions about a trip leave them out.

## Why this one

| Source | Why not |
| --- | --- |
| Booking.com Demand API | [managed affiliate partners only](https://developers.booking.com/demand/docs/getting-started/prerequisites) |
| Amadeus Self-Service | [closed in 2026](https://www.phocuswire.com/amadeus-shut-down-self-service-apis-portal-developers) |
| Scraping (Apify, SERP services) | paid by the search |

The provider is behind the `StayRates` port (`src/domain/trip/stay-rates.ts`). Another one is one file
in `src/infra` and a line in `src/server/stay-rates.ts`.

## What it costs

[Searching is free](https://docs.nuitee.com/reference/api-pricing-usage-costs) within a 5,000 to 1
search-to-book ratio and fair use; more "may be billed". **Until people book through
trip-io it has no bookings to set searches against.** Ask Nuitée whether that is fine before relying on
it. What holds the number down meanwhile:

- prices are kept in Redis for 6 hours, by hotel, dates and party; "no room" is kept too;
- which hotel a place is, is kept in `place_external` (provider `liteapi`), and looked for again after
  30 days when it was not found;
- at most 500 calls a day for everyone (`LITEAPI_GLOBAL_PER_DAY`), and 100 for one traveller.

We found nothing in the reference about keeping prices, for or against.

## Booking

"Book" on a priced stay, in the cost card on the web and on the phone's Trip tab, opens the
[booking site Nuitée hosts](https://docs.nuitee.com/docs/whitelabel-booking-site) at that hotel, for
the stay's dates and party ([deep links](https://docs.nuitee.com/docs/deeplinking-to-whitelabel)). The
phone opens it in its in-app browser. Nuitée takes the payment, sends the confirmation and looks after
the guest. trip-io holds no card, guest or booking, and does not learn that a stay was booked:
bookings are in the Nuitée dashboard, those from a trip marked `clientReference=trip-io`.

| | Hosted site (built) | Their API and payment SDK |
| --- | --- | --- |
| Payment, confirmation email, support | Nuitée | Nuitée charges the card; confirmations and [failed bookings are ours](https://docs.nuitee.com/docs/user-payment) |
| What we keep | nothing | guests' names and emails, bookings, cancellations |
| On the phone | in-app browser | a separate native package; Expo support not documented |
| Looks like trip-io | logo, colours, own domain | fully |

**Commission** is the markup set in the Nuitée dashboard. It is not in this code; the account's default
applies to the rates we ask for too. It is
[paid weekly after checkout](https://docs.nuitee.com/docs/revenue-management-and-commission), through
Stripe Connect Express.

Open questions:

- **Payout to Georgia.** Georgia is on neither of Stripe's lists,
  [Connect](https://docs.stripe.com/connect/cross-border-payouts) or
  [Global Payouts](https://docs.stripe.com/global-payouts/recipient-countries). Ask Nuitée.
- The card shows the price Nuitée says to show the public; the hosted site may charge less. ibis Styles
  Tbilisi, 12 to 14 July 2027, sandbox: €227 against €198.
- A trip does not hold children's ages, so the site opens with each child aged 8.

## Where they are used

| Where | What |
| --- | --- |
| The planner | one night at the start of the trip, for every bed it may choose: what the model is told, and what the budget is fitted by |
| The trip screen | each stay on its own dates. The page shows usual prices at once and the real ones when they arrive |
| Questions about a trip | the same prices as the trip screen; a test account's are left out |

## What a price is

The cheapest room, or rooms, that hold the party: the price the provider says to show the public
(`suggestedSellingPrice`), or failing that what it charges, plus fees paid at the hotel in euros. Two
adults share a room. Hotels ask for children's ages and a trip does not hold them, so each is taken to
be 8. Guests are taken to be from the US, the provider's default; some rates depend on it.

A stay that has begun goes back to its usual price: it can no longer be asked for.
