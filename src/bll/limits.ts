import { countUse } from "../dal/usage.ts";

// What a paid call may cost before it is refused. A limit per traveller alone
// does not bound the bill: a guest session is free to make, and each starts
// with a full allowance. So every paid call also has one ceiling for everyone.

export type Count = (
  key: string,
  windowSeconds: number,
  now: Date,
) => Promise<number>;

export type Limit = { key: string; seconds: number; max: number };

export const MINUTE = 60;
export const DAY = 86_400;

/**
 * Counts one use against each limit in turn, and stops at the first that is
 * spent. The narrow limits go first, so one traveller over their own does not
 * use up everyone's.
 */
export async function withinLimits(
  limits: readonly Limit[],
  now: Date,
  count: Count = countUse,
): Promise<boolean> {
  for (const { key, seconds, max } of limits) {
    if ((await count(key, seconds, now)) > max) return false;
  }
  return true;
}

/** Building a trip: up to two model calls, roads and ratings. */
export const buildLimits = (userId: string): Limit[] => [
  { key: `build:user:${userId}:m`, seconds: MINUTE, max: 5 },
  { key: `build:user:${userId}:d`, seconds: DAY, max: 30 },
  { key: "build:all:d", seconds: DAY, max: 500 },
];

/** A question about a trip: one model call. */
export const askLimits = (userId: string): Limit[] => [
  { key: `ask:user:${userId}:m`, seconds: MINUTE, max: 10 },
  { key: `ask:user:${userId}:d`, seconds: DAY, max: 100 },
  { key: "ask:all:d", seconds: DAY, max: 3_000 },
];

/** A "closed today" report: each published one runs the matcher. */
export const closedReportLimits = (userId: string): Limit[] => [
  { key: `closed:user:${userId}:d`, seconds: DAY, max: 10 },
];

/** Guesses at the operator panel's password, from one address. */
export const adminLoginLimits = (address: string): Limit[] => [
  { key: `admin-login:${address}`, seconds: 15 * MINUTE, max: 10 },
];
