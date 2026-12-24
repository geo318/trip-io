import { createHash } from "node:crypto";
import { type Constraints, PROMPT_VERSION } from "./constraints.ts";
import {
  COMFORT_EUR_PER_DAY,
  dailyAllowance,
  GENEROUS_EUR_PER_DAY,
} from "./feasibility.ts";

// The warm-start cache key, which deliberately forgets the details that don't
// change the plan's shape (exact dates, exact budget).

const partyKind = ({ adults, children }: Constraints["party"]) =>
  children > 0
    ? "family"
    : adults === 1
      ? "solo"
      : adults === 2
        ? "couple"
        : "group";

function budgetBand(c: Constraints) {
  // The same money goes further with a car and a free bed, and the same plan
  // does not suit both.
  const { daily } = dailyAllowance(c);
  return daily < COMFORT_EUR_PER_DAY
    ? "low"
    : daily < GENEROUS_EUR_PER_DAY
      ? "mid"
      : "high";
}

/**
 * The coarse constraint hash. Two requests with the same key should be happy
 * with the same places in the same order; the scheduler re-times a cached plan
 * against the real dates, so dates only contribute their month (season).
 */
export function cacheKey(c: Constraints): string {
  const shape = {
    v: PROMPT_VERSION,
    // In order: the same places the other way round is a different trip.
    places: c.places,
    start: c.start,
    finish: c.finish,
    days: c.days,
    pace: c.pace,
    dayEnds: c.dayEnds,
    interests: [...c.interests].sort(),
    party: partyKind(c.party),
    mobility: c.mobility,
    month: Number(c.startDate.slice(5, 7)),
    budget: budgetBand(c),
    // Wishes change which places suit, so a plan composed for other wishes
    // is never served for these.
    notes: c.notes.trim().toLowerCase().replace(/\s+/g, " "),
    // A plan composed without a sight the traveller insists on is not theirs.
    mustSee: c.mustSee.map((s) => s.id).sort(),
    // Nor one that goes where they said no to.
    avoid: [...c.avoid].sort(),
    // Days planned around one house do not suit a stay somewhere else.
    home: c.home ? c.home.lonLat.map((x) => x.toFixed(3)) : null,
  };
  return createHash("sha256").update(JSON.stringify(shape)).digest("hex");
}
