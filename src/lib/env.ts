import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

// The environment, validated. `next.config.ts` imports this file, so a build
// with a missing or malformed variable fails before it deploys rather than
// shipping a page that quietly does less.

export const env = createEnv({
  server: {
    /**
     * The token for the Directions API (src/infra/mapbox-directions.ts).
     * Server-only, and not the browser's token: the browser's is public and
     * restricted to this app's origins; this one is never sent anywhere but
     * Mapbox. Unset, route requests answer "not configured" and the map shows
     * stops without a road.
     */
    MAPBOX_DIRECTIONS_TOKEN: z.string().min(1).optional(),
    /**
     * What the routes proxy will spend (src/bll/route.ts). Each count is
     * Directions requests, the billable unit. These stop requests; a Mapbox
     * usage alert only sends an email.
     */
    ROUTES_USER_PER_MINUTE: z.coerce.number().int().positive().optional(),
    ROUTES_USER_PER_DAY: z.coerce.number().int().positive().optional(),
    ROUTES_GLOBAL_PER_MINUTE: z.coerce.number().int().positive().optional(),
    ROUTES_GLOBAL_PER_DAY: z.coerce.number().int().positive().optional(),
    /**
     * Tripadvisor's Terra API key (src/infra/tripadvisor.ts), for the ratings,
     * reviews and photos on a place. Server-only: it rides in a header to
     * Tripadvisor and goes nowhere else. Unset, places show without them.
     */
    TRIPADVISOR_API_KEY: z.string().min(1).optional(),
    /**
     * Apify's API token (src/infra/apify-tripadvisor.ts), for reading
     * Tripadvisor's destination lists of restaurants and things to do. Server-
     * only, sent in a header to Apify. Unset, places are rated by Google alone.
     */
    APIFY_TOKEN: z.string().min(1).optional(),
    /**
     * What the place-enrichment use case will spend (src/bll/place-enrichment.ts).
     * Each open place is about three billable calls, so these are what stand
     * between a busy day and the bill. Unset, the defaults apply.
     */
    TRIPADVISOR_USER_PER_DAY: z.coerce.number().int().positive().optional(),
    /**
     * How long what Tripadvisor said about a place is kept in Redis, in
     * seconds. Unset, 12 hours. 0 keeps nothing: the one switch back to
     * reading the provider on every visit.
     */
    TRIPADVISOR_CONTENT_TTL_S: z.coerce.number().int().min(0).optional(),
    /**
     * Upstash Redis, over REST (src/infra/upstash.ts): where that content is
     * kept. Vercel's Redis integration sets both under these names. Unset,
     * nothing is kept and every visit asks the provider.
     */
    UPSTASH_REDIS_REST_URL: z.url().optional(),
    UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
    TRIPADVISOR_GLOBAL_PER_DAY: z.coerce.number().int().positive().optional(),
    /**
     * Google's Places API (New) key (src/infra/google-places.ts), for the same
     * panel as Tripadvisor's. Server-only: it rides in a header to Google and
     * goes nowhere else (the photographs' addresses it resolves carry no key).
     * Restrict it in Google Cloud to the Places API (New). Unset, the panel shows
     * Tripadvisor's alone.
     */
    GOOGLE_PLACES_API_KEY: z.string().min(1).optional(),
    /**
     * What opening a place may spend on Google (src/bll/place-enrichment.ts).
     * An open place is a Details call and up to six photograph calls, all
     * billed; one served from Redis is free and not counted against the day's
     * total. Unset, the defaults in src/server/routes/enrichment.ts apply.
     */
    GOOGLE_PLACES_USER_PER_DAY: z.coerce.number().int().positive().optional(),
    GOOGLE_PLACES_GLOBAL_PER_DAY: z.coerce.number().int().positive().optional(),
    /**
     * How long what Google said about a place is kept in Redis, in seconds.
     * Unset, 60 days. 0 keeps nothing: the one switch back to reading Google on
     * every visit.
     */
    GOOGLE_PLACES_CONTENT_TTL_S: z.coerce.number().int().min(0).optional(),
    /**
     * Nuitée's LiteAPI key (src/infra/liteapi.ts), for what hotels ask on a
     * trip's dates. Server-only. One that starts `sand_` is a test key, and its
     * prices are shown as test prices. Unset, beds are at their usual price.
     */
    LITEAPI_KEY: z.string().min(1).optional(),
    /** Calls to it, everyone together, per day (src/bll/stay-rates.ts). Unset, 500. */
    LITEAPI_GLOBAL_PER_DAY: z.coerce.number().int().positive().optional(),
    /**
     * The booking site Nuitée hosts for the account, e.g.
     * https://yourname.nuitee.link: where "Book" opens. Unset, nothing is
     * bookable. A test site for a test key, a live one for a live key.
     */
    LITEAPI_BOOKING_SITE: z.url({ protocol: /^https$/ }).optional(),
    /**
     * Partner links that pay a commission (docs/partner-links.md), each as the
     * partner or its network gave it. `{place}` in one becomes the town. Unset,
     * that thing is not offered.
     */
    PARTNER_INSURANCE_URL: z.url({ protocol: /^https$/ }).optional(),
    PARTNER_CAR_URL: z.url({ protocol: /^https$/ }).optional(),
    PARTNER_TOURS_URL: z.url({ protocol: /^https$/ }).optional(),
    PARTNER_ESIM_URL: z.url({ protocol: /^https$/ }).optional(),
    /**
     * The operator panel's login (src/app/admin). One username and password,
     * compared in constant time; there is no account behind them. Unset, the
     * panel stays shut and says so. Choose a long password: it is the only
     * thing between the internet and every traveller's email and trips.
     */
    ADMIN_USERNAME: z.string().min(1).optional(),
    ADMIN_PASSWORD: z.string().min(12).optional(),
    /** Better Auth's secret, which also signs the panel's cookie (src/lib/admin-session.ts). */
    BETTER_AUTH_SECRET: z.string().min(16).optional(),
  },
  client: {
    /**
     * The Mapbox GL JS token, for the browser. It must be a public token
     * (`pk.`), restricted in Mapbox to this app's URLs: whatever ships to the
     * browser is readable, and a secret token here would be a leak. Inlined
     * when the client is built, so it is required on Vercel; a local checkout
     * may leave it out and gets the ground colour and the itinerary list
     * instead of a map.
     */
    NEXT_PUBLIC_MAPBOX_TOKEN: process.env.VERCEL
      ? z.string().startsWith("pk.")
      : z.string().startsWith("pk.").optional(),
    /**
     * A Mapbox Studio style, if the app's own palette is built there. Unset,
     * Mapbox's light and dark streets styles are used.
     */
    NEXT_PUBLIC_MAPBOX_STYLE_LIGHT: z
      .string()
      .startsWith("mapbox://styles/")
      .optional(),
    NEXT_PUBLIC_MAPBOX_STYLE_DARK: z
      .string()
      .startsWith("mapbox://styles/")
      .optional(),
    /** A Studio style for the Terrain choice; unset, Mapbox's outdoors style. */
    NEXT_PUBLIC_MAPBOX_STYLE_TERRAIN: z
      .string()
      .startsWith("mapbox://styles/")
      .optional(),
  },
  experimental__runtimeEnv: {
    NEXT_PUBLIC_MAPBOX_TOKEN: process.env.NEXT_PUBLIC_MAPBOX_TOKEN,
    NEXT_PUBLIC_MAPBOX_STYLE_LIGHT: process.env.NEXT_PUBLIC_MAPBOX_STYLE_LIGHT,
    NEXT_PUBLIC_MAPBOX_STYLE_DARK: process.env.NEXT_PUBLIC_MAPBOX_STYLE_DARK,
    NEXT_PUBLIC_MAPBOX_STYLE_TERRAIN:
      process.env.NEXT_PUBLIC_MAPBOX_STYLE_TERRAIN,
  },
  // `.env.example` lists every key with an empty value; empty means unset.
  emptyStringAsUndefined: true,
});
