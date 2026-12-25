import type { QuietHours } from "./route.ts";

// What a watch is set to when the traveller has not said otherwise. These are
// the numbers the budget enforcer spends, so they live in the domain where a
// test can hold them, not as defaults scattered through an INSERT.

/**
 * Night in Tbilisi. An alert that arrives at 03:00 is not more useful for
 * having arrived sooner; it is a disruption the product caused rather than
 * reported.
 */
export const DEFAULT_QUIET_HOURS: QuietHours = { start: "22:00", end: "08:00" };

/** Every way a watch can reach someone. Mirrors `delivery_channel`. */
export const channels = ["push", "email", "briefing"] as const;
export type Channel = (typeof channels)[number];

/**
 * The detector families a traveller can switch off for a trip. A family is the
 * namespace of the event kinds it writes (`event.festival` is "event"); the
 * matcher mutes by that prefix, so a name here that no kind uses would mute
 * nothing, and `settings.test.ts` holds the two together.
 */
export const muteFamilies = [
  "weather",
  "road",
  "event",
  "safety",
  "hours",
  "rail",
] as const;
export type MuteFamily = (typeof muteFamilies)[number];

/** "HH:MM", 24-hour, Tbilisi — the only clock the product tells time on. */
export const CLOCK_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * The briefing in the app, which costs the traveller nothing to receive. Push
 * and email are both opt-in: neither is sent until it is switched on for the
 * trip, on the watch settings screen.
 */
export const DEFAULT_CHANNELS = ["briefing"] as const;

/** A trip's owner, and the channels its watch may use. */
export type Contact = {
  email: string;
  emailVerified: boolean;
  isAnonymous: boolean;
  channels: readonly string[];
};

/**
 * The address a briefing may be emailed to, or null when it may not be.
 *
 * Three things have to hold. The traveller switched email on for this trip. The
 * address is proved theirs: anyone can type someone else's when signing up, and
 * that person did not ask for a daily email. And it is an address at all —
 * Better Auth gives every guest a generated placeholder (`<id>@anonymous.…`)
 * because the column is NOT NULL, so a guest is recognised by the flag, never
 * by a missing email.
 */
export const emailRecipient = (contact: Contact | null): string | null =>
  contact?.channels.includes("email") &&
  contact.emailVerified &&
  !contact.isAnonymous
    ? contact.email
    : null;

/**
 * How many times a trip may be interrupted, ever. Roughly one every other day,
 * held between 2 and 6 — the plan's "3–5 for a 7-day trip", written so that a
 * weekend and a fortnight both get a sensible number.
 *
 * The cap is a budget, not a target. Its job is to make the system choose: with
 * four to spend over a week, the fifth merely-interesting thing has to lose to
 * something better, and that competition is the whole product.
 */
export const capForDays = (days: number): number =>
  Math.max(2, Math.min(6, Math.round(days * 0.6)));

/** Whole days a trip spans, counted inclusively. */
export const tripDays = (startsAt: string, endsAt: string): number =>
  Math.max(
    1,
    Math.ceil((Date.parse(endsAt) - Date.parse(startsAt)) / 86_400_000),
  );

export type WatchDefaults = {
  channels: readonly string[];
  quietHours: QuietHours;
  cap: number;
};

/** What a trip's watch is set to the first time it is written. */
export const watchDefaults = (header: {
  startsAt: string;
  endsAt: string;
}): WatchDefaults => ({
  channels: DEFAULT_CHANNELS,
  quietHours: DEFAULT_QUIET_HOURS,
  cap: capForDays(tripDays(header.startsAt, header.endsAt)),
});
