import {
  briefingBundle,
  briefingOn,
  byId,
  contactFor,
  latestBriefing,
  liveTripDays,
  markOpened,
  recordEmail,
  type StoredBriefing,
  saveBriefing,
  stopsOn,
  unresolvedStops,
} from "../dal/briefings.ts";
import { lastChecksFor } from "../dal/checks.ts";
import { briefingOfferFor } from "../dal/interventions.ts";
import { enqueue } from "../dal/jobs.ts";
import { placeNames } from "../dal/places.ts";
import { loadTrip } from "../dal/trips.ts";
import { withTransaction } from "../dal/tx.ts";
import { DUE_SECOND, DUE_THIRD } from "../domain/queue.ts";
import { dayKey } from "../domain/trip/document.ts";
import {
  type Briefer,
  type Briefing,
  type BriefingItem,
  type BriefingRejection,
  brieferInput,
  bundle,
  type ChangeRow,
  type ComposeInput,
  type Coverage,
  changePlaceIds,
  changePreview,
  dayIndexOf,
  fallbackBriefing,
  type Mailer,
  quietBriefing,
  readDraft,
  withCoverage,
} from "../domain/watch/briefing.ts";
import { recentlyChecked } from "../domain/watch/checks.ts";
import { briefingOffers } from "../domain/watch/interrupt.ts";
import { type Contact, emailRecipient } from "../domain/watch/settings.ts";
import { SOURCE as WEATHER_SOURCE } from "../domain/watch/weather.ts";
import { renderBriefingEmail } from "../infra/briefing-email.ts";
import { withModelRefs } from "../infra/model-refs.ts";
import { briefWithOpenAI } from "../infra/openai-briefing.ts";
import { emailConfigured, sendWithResend } from "../infra/resend.ts";

// Stage 6, in the order it happens: find the mornings, gather what there is to
// say, write it once, store it, and send it by email to those who asked.
//
// The split between `scheduleBriefings` and `writeBriefing` is the cron rule
// from docs/implementation-plan.md §5, not a style choice. The 03:30 handler
// touches no model: it finds the trips and posts one job each, so its runtime
// is a query however many travellers exist. The model call happens in the
// drain, where the 240s budget, the backoff and the give-up-at-five already
// live — and where a model outage at 03:30 costs the prose rather than a day.

export const BRIEFING_JOB = "briefing";

/** One briefing's email. Its own job, so a failed send is retried by itself. */
export const BRIEFING_EMAIL_JOB = "briefing-email";

/** Tbilisi's 07:30 is 03:30 UTC, which is when this is meant to run. */
export const BRIEFING_HOUR_TBILISI = "07:30";

export type ScheduleReport = {
  date: string;
  /** Trip-days found with a morning and no briefing yet. */
  trips: number;
  queued: number;
  ms: number;
};

/**
 * The cron handler. Idempotent by construction: `liveTripDays` excludes trips
 * that already have a briefing for the date, and the unique index on
 * `(trip_id, day)` settles the race that only narrows. Running it twice by hand
 * costs two queries and no model calls.
 */
export async function scheduleBriefings(
  now: Date = new Date(),
): Promise<ScheduleReport> {
  const started = Date.now();
  const date = dayKey(now);
  const trips = await liveTripDays(date);

  for (const trip of trips) {
    // Ahead of whatever the night left unread: this one is for 07:30.
    await enqueue(BRIEFING_JOB, { tripId: trip.tripId, date }, DUE_THIRD);
  }

  return {
    date,
    trips: trips.length,
    queued: trips.length,
    ms: Date.now() - started,
  };
}

export type BriefingDeps = {
  brief?: Briefer;
  now?: () => Date;
  /**
   * Set by the drain on a job's final attempt. A composer that cannot be
   * reached is worth retrying — a 503 from the provider is usually a minute
   * old, and a briefing written from the fallback is plainer than one the model
   * would have written. But it is only worth retrying while retries remain:
   * past that the choice is between the plain briefing and none at all, and the
   * briefing is the only channel this product has.
   */
  lastChance?: boolean;
};

export type WriteOutcome =
  | {
      ok: true;
      briefingId: string;
      tripId: string;
      date: string;
      quiet: boolean;
      items: number;
      /** Items that did not fit this briefing and wait for tomorrow. */
      overflow: number;
      rejections: BriefingRejection[];
      /** Whether an email was queued: only to a traveller who asked for one. */
      email: "queued" | "skipped";
    }
  | {
      ok: false;
      tripId: string;
      date: string;
      reason: "no-morning" | "already-written";
    };

/**
 * One trip-day's briefing, written and stored. The job handler.
 *
 * Storing it is delivering it: the briefing is in the app from then on. The
 * store is also the claim, so a second run that loses the race stops there. The
 * email is posted in the same transaction as a job of its own
 * (`sendBriefingEmail`): this job cannot be retried once the briefing exists,
 * so a send made here and lost would be lost for good.
 */
export async function writeBriefing(
  tripId: string,
  date: string,
  deps: BriefingDeps = {},
): Promise<WriteOutcome> {
  const now = deps.now?.() ?? new Date();

  // Re-checked here and not only in the scheduler: a job can be retried hours
  // after it was posted, by which time the morning may already have been
  // written by a hand-run cron.
  if (await briefingOn(tripId, date)) {
    return { ok: false, tripId, date, reason: "already-written" };
  }

  const [trips, stops] = await Promise.all([
    liveTripDays(date),
    stopsOn(tripId, date),
  ]);
  const trip = trips.find((t) => t.tripId === tripId);
  if (!trip || stops.length === 0) {
    return { ok: false, tripId, date, reason: "no-morning" };
  }

  const { taken, overflow } = bundle(await briefingBundle(tripId, now));
  const input: ComposeInput = {
    tripId,
    day: {
      date,
      index: dayIndexOf(trip.startsAt, date),
      stops,
    },
    items: taken,
    now,
  };

  // What has not been looked at: matches the judge owes an answer on, and
  // weather that could not be had or was never matched. Every briefing says so,
  // and only a quiet one with neither may say "all clear".
  const [unresolved, checks] = await Promise.all([
    unresolvedStops(tripId, now),
    lastChecksFor(tripId, WEATHER_SOURCE, now),
  ]);
  const coverage: Coverage = {
    unresolved,
    checked: recentlyChecked(checks, now),
  };

  let briefing: Briefing;
  let rejections: BriefingRejection[] = [];

  if (taken.length === 0) {
    // No model call on a quiet day — see src/domain/watch/briefing.ts for why
    // that is a correctness decision and not only a cost one.
    briefing = quietBriefing({ ...input, ...coverage });
  } else {
    const ask = brieferInput(input, {
      title: trip.title,
      party: trip.party,
      pace: trip.pace,
      prefs: trip.prefs,
    });

    let raw: unknown;
    try {
      raw = await withModelRefs({ tripId }, () =>
        (deps.brief ?? briefWithOpenAI)(ask),
      );
    } catch (error) {
      // Thrown on, so the queue's backoff gets to try again — unless there is
      // nothing left to try, in which case the morning gets the plain briefing
      // rather than silence.
      if (!deps.lastChance) throw error;
      briefing = withCoverage(fallbackBriefing(input), coverage);
      rejections = [
        {
          reason: "composer-unreachable",
          detail: (error as Error).message.slice(0, 500),
        },
      ];
      return finish(input, briefing, rejections, taken, overflow);
    }

    const read = readDraft(raw, input);
    briefing = withCoverage(read.briefing, coverage);
    if (!read.ok) rejections = read.rejections;
  }

  return finish(input, briefing, rejections, taken, overflow);
}

/**
 * Store, queue the email, report. Shared by the three ways a briefing gets
 * written — composed, refused into the fallback, or written without a model at
 * all — because the claim must not differ between them.
 */
async function finish(
  input: ComposeInput,
  briefing: Briefing,
  rejections: BriefingRejection[],
  taken: readonly BriefingItem[],
  overflow: readonly unknown[],
): Promise<WriteOutcome> {
  const { tripId } = input;
  const date = input.day.date;

  // The change's moves become absolute against the day as it stands now, so
  // accepting it tomorrow cannot move a stop twice. Only read when there is a
  // change to translate — most mornings have none.
  const clocks = briefing.change
    ? new Map(Object.entries((await loadTrip(tripId))?.doc.nodes ?? {}))
    : new Map();

  const emailTo = emailRecipient(await contactFor(tripId));
  const saved = await withTransaction(async (tx) => {
    const row = await saveBriefing(tx, {
      tripId,
      date,
      dayIndex: input.day.index,
      quiet: briefing.quiet,
      document: briefing,
      emailTo,
      matchIds: briefing.matchIds,
      // One per event, not per pair: the same rain over two stops is one thing
      // the traveller was told (src/dal/briefings.ts).
      offers: briefingOffers({
        items: taken,
        change: briefing.change,
        clocks,
        now: input.now,
      }),
    });
    if (row && emailTo) {
      await enqueue(BRIEFING_EMAIL_JOB, { briefingId: row.id }, DUE_SECOND, tx);
    }
    return row;
  });

  if (!saved) {
    return { ok: false, tripId, date, reason: "already-written" };
  }

  return {
    ok: true,
    briefingId: saved.id,
    tripId,
    date,
    quiet: briefing.quiet,
    items: taken.length,
    overflow: overflow.length,
    rejections,
    email: emailTo ? "queued" : "skipped",
  };
}

export type EmailDeps = {
  mail?: Mailer;
  /** The origin every link in the email points at. */
  appUrl?: string;
  load?: (
    briefingId: string,
  ) => Promise<Pick<
    StoredBriefing,
    "tripId" | "document" | "emailSentAt"
  > | null>;
  contact?: (tripId: string) => Promise<Contact | null>;
  record?: typeof recordEmail;
};

export type EmailOutcome =
  | { email: "sent" }
  | { email: "skipped"; reason: "gone" | "already-sent" | "not-wanted" }
  | { email: "failed"; error: string };

/**
 * The email job. Throws when the provider may yet take the message, so the
 * queue's backoff tries again; every attempt sends the same key, so one that got
 * through without our hearing of it is not delivered twice.
 *
 * A message the provider will never take, or an environment with no key, is
 * recorded and not retried. Whatever happened is in `briefing.email_error`.
 */
export async function sendBriefingEmail(
  briefingId: string,
  deps: EmailDeps = {},
): Promise<EmailOutcome> {
  const record = deps.record ?? recordEmail;
  const briefing = await (deps.load ?? byId)(briefingId);
  if (!briefing) return { email: "skipped", reason: "gone" };
  if (briefing.emailSentAt) return { email: "skipped", reason: "already-sent" };

  // Asked again and not only when the briefing was written: a retry can come
  // half an hour later, after the traveller has switched email off.
  const { tripId } = briefing;
  const to = emailRecipient(await (deps.contact ?? contactFor)(tripId));
  if (!to) return { email: "skipped", reason: "not-wanted" };

  const appUrl = (deps.appUrl ?? process.env.APP_URL ?? "").replace(/\/$/, "");
  if (!appUrl || (!deps.mail && !emailConfigured())) {
    const error = !appUrl
      ? "APP_URL is not set"
      : "RESEND_API_KEY or BRIEFING_FROM is not set";
    await record(briefingId, to, { sent: false, error });
    return { email: "failed", error };
  }

  const settings = `${appUrl}/trips/${tripId}/watch`;
  const result = await (deps.mail ?? sendWithResend)({
    to,
    ...renderBriefingEmail(briefing.document, {
      briefing: `${appUrl}/trips/${tripId}/briefing`,
      settings,
      pixel: `${appUrl}/api/briefings/${briefingId}/opened.gif`,
    }),
    key: `briefing/${briefingId}`,
    unsubscribe: settings,
  });

  await record(briefingId, to, result);
  if (result.sent) return { email: "sent" };
  if (result.retry) throw new Error(`briefing email: ${result.error}`);
  return { email: "failed", error: result.error };
}

/**
 * What the in-app briefing shows. Today's if it has been written, otherwise the
 * last one: at 06:00 the traveller has not had this morning's yet, and
 * yesterday's is still the last thing the system said.
 */
export async function briefingView(
  tripId: string,
  now: Date = new Date(),
): Promise<StoredBriefing | null> {
  return (
    (await briefingOn(tripId, dayKey(now))) ?? (await latestBriefing(tripId))
  );
}

export type BriefingPage = {
  briefing: StoredBriefing;
  /**
   * The before-and-after of the recommended change, already resolved, and the
   * intervention it was recorded as — where it is accepted or dismissed, on the
   * same card a push opens. Null on a briefing written before offers were.
   */
  change: {
    sentence: string;
    rows: ChangeRow[];
    interventionId: string | null;
  } | null;
};

/**
 * The in-app briefing, with the one thing the stored document cannot carry: the
 * names of any places the change would swap in. Proposals hold catalogue ids,
 * and an id is not something to show a traveller.
 *
 * Access is the caller's to check — the page knows whose trip it is
 * (src/bll/trip-document.ts, accessTrip) and this only reads.
 */
export async function briefingPage(
  tripId: string,
  now: Date = new Date(),
): Promise<BriefingPage | null> {
  const briefing = await briefingView(tripId, now);
  if (!briefing) return null;

  const change = briefing.document.change;
  if (!change) return { briefing, change: null };

  const ids = changePlaceIds(change);
  const [names, interventionId] = await Promise.all([
    ids.length > 0 ? placeNames(ids) : new Map<string, string>(),
    briefingOfferFor(tripId, change.matchId),
  ]);

  return {
    briefing,
    change: {
      sentence: change.sentence,
      rows: changePreview(change, briefing.document.day.stops, names),
      interventionId,
    },
  };
}

/** Opened, once. The kill-criteria stamp (src/dal/briefings.ts). */
export async function openBriefing(
  id: string,
  via: "email" | "app",
): Promise<boolean> {
  const briefing = await byId(id);
  if (!briefing) return false;
  await markOpened(id, via);
  return true;
}
