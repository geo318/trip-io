# Hotel prices

What hotels really ask on a trip's dates, for its party, from **LiteAPI** (Nuitée, also sold as Nuitée
Connect; <https://docs.nuitee.com>). Without a key, or for a place nobody sells online, a bed costs the
usual price of its kind (`docs/trip-costs.md`), as before.

Written 2026-12-25 from the reference. **Nothing here has run against the live API yet**:
`pnpm smoke:hotel-prices` is how to find out.

## Setting it up

1. Sign up at Nuitée and copy an API key. A sandbox key starts `sand_`, is free, and takes 5 requests
   a second. A production key needs a payment card on the account.
2. `LITEAPI_KEY` in `.env` and in Vercel.
3. `pnpm smoke:hotel-prices`. It checks the replies' shapes, that a price is for the whole stay (the
   reference does not say), and how many places it covers in Tbilisi, Batumi, Stepantsminda, Mestia
   and Sighnaghi.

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
search-to-book ratio and fair use; more "may be billed". **trip-io takes no bookings, so it has no
bookings to set searches against.** Ask Nuitée whether showing prices without booking is fine before
relying on it. What holds the number down meanwhile:

- prices are kept in Redis for 6 hours, by hotel, dates and party; "no room" is kept too;
- which hotel a place is, is kept in `place_external` (provider `liteapi`), and looked for again after
  30 days when it was not found;
- at most 500 calls a day for everyone (`LITEAPI_GLOBAL_PER_DAY`), and 100 for one traveller.

We found nothing in the reference about keeping prices, for or against.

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
