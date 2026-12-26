import {
  RATE_SEARCHES_PER_DAY,
  type StayRateDeps,
  stayRateDefaults,
} from "@/bll/stay-rates.ts";
import { liteApi } from "@/infra/liteapi.ts";
import { upstashRates } from "@/infra/upstash.ts";
import { env } from "@/lib/env.ts";

const provider = liteApi({
  key: env.LITEAPI_KEY,
  bookingSite: env.LITEAPI_BOOKING_SITE,
});

/**
 * What hotels really ask, from LiteAPI, kept in Redis for a few hours
 * (docs/hotel-prices.md). Without a key every bed is at its usual price;
 * without Redis every look asks, under the same daily ceiling.
 */
export const stayRates: StayRateDeps = {
  ...stayRateDefaults(),
  provider,
  perDay: env.LITEAPI_GLOBAL_PER_DAY ?? RATE_SEARCHES_PER_DAY,
  kept:
    env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN
      ? upstashRates({
          url: env.UPSTASH_REDIS_REST_URL,
          token: env.UPSTASH_REDIS_REST_TOKEN,
          // A test account's prices are never served as a real one's.
          provider: provider.test ? "liteapi-test" : "liteapi",
        })
      : undefined,
};
