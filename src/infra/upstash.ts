import type {
  EnrichOutcome,
  KeptContent,
} from "../domain/catalogue/enrichment.ts";
import type { KeptRatings, RatedOutcome } from "../domain/catalogue/ratings.ts";
import type { KeptRates } from "../domain/trip/stay-rates.ts";

// Redis over Upstash's REST API, behind the domain's KeptContent port. HTTP and
// not a TCP client: a serverless function that opens a socket per invocation
// exhausts a small Redis's connections, and Vercel's own Redis is Upstash's.
//
// A command is a JSON array POSTed to the database's URL with the token as a
// bearer; the answer is `{ result }` or `{ error }`. Two commands are used, GET
// and SET with EX, so what is kept always has a lifetime and never outstays it.
//
// Failures throw, and the use case treats every throw as a miss. The timeout is
// short on purpose: a store slower than the provider it is meant to spare is
// worse than none.

const TIMEOUT_MS = 1_500;

/**
 * The key's version is part of it. A change to what is stored (Enrichment's
 * shape) bumps it, and old entries are never read by new code: they age out.
 * 2: the provider joined the key, and a photo gained a smaller `preview`.
 */
const VERSION = 2;
const keyFor = (provider: string, placeId: string) =>
  `place-enrichment:v${VERSION}:${provider}:${placeId}`;

type RedisOptions = {
  url: string;
  token: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
};

/** One command, sent as Upstash's REST API wants it; any failure throws. */
function redis({
  url,
  token,
  timeoutMs = TIMEOUT_MS,
  ...options
}: RedisOptions) {
  const send = options.fetch ?? fetch;
  return async function command(args: (string | number)[]): Promise<unknown> {
    const res = await send(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    // Never include the body or the URL in the error: either can carry the token.
    if (!res.ok) throw new Error(`redis ${res.status}`);
    const body = (await res.json()) as { result?: unknown; error?: string };
    if (body.error) throw new Error("redis refused the command");
    return body.result ?? null;
  };
}

export function upstashContent(
  options: RedisOptions & {
    /** Whose content this holds: two providers' answers for one place are two entries. */
    provider: string;
  },
): KeptContent {
  const { provider } = options;
  const command = redis(options);

  return {
    async get(placeId) {
      const raw = await command(["GET", keyFor(provider, placeId)]);
      if (typeof raw !== "string") return null;
      try {
        const kept = JSON.parse(raw) as {
          v?: number;
          outcome?: EnrichOutcome;
        };
        // Something this code did not write, or an older shape: not trusted.
        return kept.v === VERSION && typeof kept.outcome?.ok === "boolean"
          ? kept.outcome
          : null;
      } catch {
        return null;
      }
    },

    async set(placeId, outcome, ttlSeconds) {
      const ttl = Math.max(1, Math.floor(ttlSeconds));
      await command([
        "SET",
        keyFor(provider, placeId),
        JSON.stringify({ v: VERSION, outcome }),
        "EX",
        ttl,
      ]);
    },
  };
}

/** 1: a town's rated places, as RatedOutcome. Bumped like VERSION above. */
const RATINGS_VERSION = 1;

/**
 * A town's rated places, behind the domain's KeptRatings port: one entry per
 * provider, town and kind, never per traveller, and always with a lifetime.
 */
export function upstashRatings(
  options: RedisOptions & { provider: string },
): KeptRatings {
  const { provider } = options;
  const command = redis(options);
  const keyFor = (key: string) =>
    `place-ratings:v${RATINGS_VERSION}:${provider}:${key}`;

  return {
    async get(key) {
      const raw = await command(["GET", keyFor(key)]);
      if (typeof raw !== "string") return null;
      try {
        const kept = JSON.parse(raw) as { v?: number; outcome?: RatedOutcome };
        return kept.v === RATINGS_VERSION &&
          typeof kept.outcome?.ok === "boolean"
          ? kept.outcome
          : null;
      } catch {
        return null;
      }
    },

    async set(key, outcome, ttlSeconds) {
      await command([
        "SET",
        keyFor(key),
        JSON.stringify({ v: RATINGS_VERSION, outcome }),
        "EX",
        Math.max(1, Math.floor(ttlSeconds)),
      ]);
    },
  };
}

/** 1: euros for a stay, or null when there was no room. Bumped like VERSION above. */
const RATES_VERSION = 1;

/** What hotels ask for a stay, behind the domain's KeptRates port. */
export function upstashRates(
  options: RedisOptions & { provider: string },
): KeptRates {
  const { provider } = options;
  const command = redis(options);
  const keyFor = (key: string) =>
    `stay-rates:v${RATES_VERSION}:${provider}:${key}`;

  return {
    async get(keys) {
      if (keys.length === 0) return new Map();
      const raw = await command(["MGET", ...keys.map(keyFor)]);
      const kept = new Map<string, number | null>();
      if (!Array.isArray(raw)) return kept;
      keys.forEach((key, i) => {
        if (raw[i] === "none") kept.set(key, null);
        const eur = Number(raw[i]);
        if (raw[i] !== null && eur > 0) kept.set(key, eur);
      });
      return kept;
    },

    async set(prices, ttlSeconds) {
      const ttl = Math.max(1, Math.floor(ttlSeconds));
      await Promise.all(
        [...prices].map(([key, eur]) =>
          command(["SET", keyFor(key), String(eur ?? "none"), "EX", ttl]),
        ),
      );
    },
  };
}
