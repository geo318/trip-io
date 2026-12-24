import { randomUUID } from "node:crypto";
import { placeFacts } from "../dal/places.ts";
import {
  checkpointAtOrBefore,
  deleteNode,
  insertCheckpoint,
  insertPatch,
  insertTrip,
  loadHeadPatch,
  loadTrip,
  loadTripRef,
  lockTrip,
  opsBetween,
  type PatchRecord,
  patchHistory,
  patchSeq,
  setHead,
  type TripRef,
  updateTripHeader,
  upsertNode,
} from "../dal/trips.ts";
import { type Tx, withTransaction } from "../dal/tx.ts";
import { refreshWatch } from "../dal/watches.ts";
import { diffDocs } from "../domain/trip/diff.ts";
import { dayKey, placeIdsOf, type TripDoc } from "../domain/trip/document.ts";
import {
  applyOps,
  type PatchOp,
  patchOps,
  placeIdsInOps,
} from "../domain/trip/patch.ts";
import { type NodeEdit, type Pushed, retime } from "../domain/trip/retime.ts";
import { straightLineTravel } from "../domain/trip/travel.ts";
import {
  type Author,
  isTimeProblem,
  type ProposalResult,
  type Violation,
  validateDoc,
  validateProposal,
} from "../domain/trip/validate.ts";
import { watchDefaults } from "../domain/watch/settings.ts";

// Writing to a trip. Every change is a patch: validated against the whole of
// every day it touches, appended to the log, and projected onto `trip_node` in
// the same transaction.
//
// The rules are the domain's (src/domain/trip/validate.ts) and the rows are the
// data layer's (src/dal/trips.ts); what lives here is the order they happen in.

/** A snapshot every N patches keeps a restore from replaying the whole log. */
export const CHECKPOINT_EVERY = 20;

export type AppendInput = {
  tripId: string;
  /** The head the client saw. A mismatch is a 409, not a merge. */
  parentId: string | null;
  intent: string;
  ops: unknown;
  author: Author;
  /** Required for `intervention`: nothing the system proposes is auto-applied. */
  acceptedBy?: string | null;
  clientSeq?: number | null;
  meta?: Record<string, unknown>;
};

export type AppendFailure =
  | { ok: false; code: "not-found" }
  | { ok: false; code: "stale"; headPatchId: string | null }
  | { ok: false; code: "invalid"; issues: string[] }
  | { ok: false; code: "patch"; message: string }
  | {
      ok: false;
      code: "violations";
      blocking: Violation[];
      violations: Violation[];
    };

export type AppendSuccess = {
  ok: true;
  patchId: string;
  seq: number;
  doc: TripDoc;
  violations: Violation[];
  /** What this patch introduced — warnings, for a traveller's own edit. */
  introduced: Violation[];
};

/**
 * Appends one patch and re-projects the nodes it touched. The whole of every
 * day the patch affects is re-validated first: system and intervention patches
 * may not introduce an error, a traveller's own edit is applied with warnings
 * (context/phase-2-design.md §3).
 */
export async function appendPatch(
  input: AppendInput,
): Promise<AppendSuccess | AppendFailure> {
  guardAuthor(input);
  return withTransaction((tx) => appendPatchIn(tx, input));
}

/** Nothing the system proposes is applied without someone accepting it. */
function guardAuthor(input: AppendInput) {
  if (input.author === "intervention" && !input.acceptedBy) {
    throw new Error("an intervention patch needs the user who accepted it");
  }
}

/**
 * `appendPatch` inside a transaction the caller already holds. Accepting an
 * intervention is the one caller: the patch and the outcome it records have to
 * commit together or not at all (docs/implementation-plan.md §6).
 */
export async function appendPatchIn(
  tx: Tx,
  input: AppendInput,
): Promise<AppendSuccess | AppendFailure> {
  guardAuthor(input);
  const locked = await lockTrip(tx, input.tripId);
  if (!locked) return { ok: false, code: "not-found" };
  if (locked.headPatchId !== input.parentId) {
    return { ok: false, code: "stale", headPatchId: locked.headPatchId };
  }

  const current = await loadTrip(input.tripId, tx);
  if (!current) return { ok: false, code: "not-found" };

  // Places the document mentions now, plus any the ops introduce.
  const proposed = patchOps.safeParse(input.ops);
  const added = proposed.success ? placeIdsInOps(proposed.data) : [];
  const places = await placeFacts([...placeIdsOf(current.doc), ...added], tx);

  const result = validateProposal(current.doc, input.ops, {
    places,
    travel: straightLineTravel,
    author: input.author,
  });
  if (!result.ok) {
    return result.kind === "invalid"
      ? { ok: false, code: "invalid", issues: result.issues }
      : result.kind === "patch"
        ? { ok: false, code: "patch", message: result.error.message }
        : {
            ok: false,
            code: "violations",
            blocking: result.blocking,
            violations: result.violations,
          };
  }

  const seq = current.seq + 1;
  const patchId = await insertPatch(tx, {
    tripId: input.tripId,
    parentId: input.parentId,
    intent: input.intent,
    ops: input.ops,
    inverseOps: result.inverse,
    author: input.author,
    acceptedBy: input.acceptedBy ?? null,
    seq,
    clientSeq: input.clientSeq ?? null,
    meta: input.meta ?? {},
  });

  for (const id of result.change.nodes) {
    const node = result.doc.nodes[id];
    if (node) await upsertNode(tx, input.tripId, id, node);
    else await deleteNode(tx, input.tripId, id);
  }
  // A header op (dates, title, pace…) is projected too, or the log would say
  // the trip got longer while every screen read the old row.
  if (result.change.trip) {
    await updateTripHeader(tx, input.tripId, result.doc.trip);
  }

  await setHead(tx, input.tripId, patchId);

  // The watch is written here rather than at trip creation because it is
  // derived from the node projection: an empty trip has no footprint to
  // watch, and a trip that has been replanned must not stay watched in a
  // region it no longer visits. Same transaction, same guarantee as the
  // projection itself.
  await refreshWatch(input.tripId, watchDefaults(result.doc.trip), tx);

  // Seq 1 is checkpointed too: the generated plan is the largest patch there
  // is, and no restore should have to replay it.
  if (seq === 1 || seq % CHECKPOINT_EVERY === 0) {
    await insertCheckpoint(tx, input.tripId, patchId, result.doc);
  }

  return {
    ok: true,
    patchId,
    seq,
    doc: result.doc,
    violations: result.violations,
    introduced: result.introduced,
  };
}

/**
 * The document as of a patch: the nearest checkpoint at or before it, with the
 * patches after it replayed. No validation on replay — each was validated when
 * it was written, and history is not rewritten.
 */
export async function docAt(
  tripId: string,
  patchId: string,
): Promise<TripDoc | null> {
  const seq = await patchSeq(tripId, patchId);
  if (seq === null) return null;

  const checkpoint = await checkpointAtOrBefore(tripId, seq);
  if (!checkpoint) return null;

  let doc = checkpoint.doc;
  for (const ops of await opsBetween(tripId, checkpoint.seq, seq)) {
    doc = applyOps(doc, patchOps.parse(ops)).doc;
  }
  return doc;
}

/**
 * Undo is an append: the stored inverse of the head patch becomes the next one.
 * The log is never rewritten, so an undo is itself undoable.
 */
export async function undoLast(
  tripId: string,
  userId: string | null,
): Promise<
  AppendSuccess | AppendFailure | { ok: false; code: "nothing-to-undo" }
> {
  const head = await loadHeadPatch(tripId);
  if (!head) return { ok: false, code: "nothing-to-undo" };

  return appendPatch({
    tripId,
    parentId: head.id,
    intent: `Undo: ${head.intent}`,
    ops: head.inverseOps,
    author: "user",
    acceptedBy: userId,
    meta: { undoOf: head.id },
  });
}

/** Restoring to an earlier patch appends the diff between then and now. */
export async function restoreTo(
  tripId: string,
  patchId: string,
  userId: string | null,
): Promise<
  | AppendSuccess
  | AppendFailure
  | { ok: false; code: "no-such-patch" }
  // The document already matches that patch (restoring right after an undo).
  | { ok: false; code: "no-change"; headPatchId: string | null }
> {
  const current = await loadTrip(tripId);
  if (!current) return { ok: false, code: "not-found" };
  const past = await docAt(tripId, patchId);
  if (!past) return { ok: false, code: "no-such-patch" };

  const ops: PatchOp[] = diffDocs(current.doc, past);
  if (ops.length === 0) {
    return { ok: false, code: "no-change", headPatchId: current.headPatchId };
  }
  return appendPatch({
    tripId,
    parentId: current.headPatchId,
    intent: "Restore an earlier version",
    ops,
    author: "user",
    acceptedBy: userId,
    meta: { restoreOf: patchId },
  });
}

/** An empty trip. Its first patch — generated or hand-built — follows. */
export function createTrip(
  header: TripDoc["trip"],
  userId: string | null,
): Promise<string> {
  return insertTrip(header, userId);
}

/** Carries a refusal out of a transaction, so that it is rolled back. */
class Refused extends Error {
  readonly failure: AppendFailure;
  constructor(failure: AppendFailure) {
    super(failure.code);
    this.failure = failure;
  }
}

/**
 * A trip and its first patch, together or not at all: a plan the store refuses
 * must not leave an empty trip in the traveller's list. `also` runs in the same
 * transaction once the plan is written; if it throws, there is no trip.
 */
export async function createTripWith(
  header: TripDoc["trip"],
  userId: string | null,
  patch: Omit<AppendInput, "tripId" | "parentId">,
  also?: (tripId: string, tx: Tx) => Promise<void>,
): Promise<(AppendSuccess & { tripId: string }) | AppendFailure> {
  try {
    return await withTransaction(async (tx) => {
      const tripId = await insertTrip(header, userId, tx);
      const written = await appendPatchIn(tx, {
        ...patch,
        tripId,
        parentId: null,
      });
      if (!written.ok) throw new Refused(written);
      await also?.(tripId, tx);
      return { ...written, tripId };
    });
  } catch (error) {
    if (error instanceof Refused) return error.failure;
    throw error;
  }
}

/**
 * The same trip on new dates: every stop moved by the same number of days,
 * under new ids, as a new trip the traveller owns. "Plan it again" on Saved.
 * The copy is validated like any patch — a museum closed on the new weekday
 * is a warning on the copy, not a reason to refuse it.
 */
export async function duplicateTrip(
  tripId: string,
  userId: string,
  startDate: string,
): Promise<{ ok: true; tripId: string } | AppendFailure> {
  const source = await loadTrip(tripId);
  if (!source) return { ok: false, code: "not-found" };

  const from = Date.parse(`${dayKey(source.doc.trip.startsAt)}T00:00:00+04:00`);
  const shift = Date.parse(`${startDate}T00:00:00+04:00`) - from;
  const move = (iso: string) => new Date(Date.parse(iso) + shift).toISOString();

  const header = {
    ...source.doc.trip,
    startsAt: move(source.doc.trip.startsAt),
    endsAt: move(source.doc.trip.endsAt),
  };
  const nodes = Object.fromEntries(
    Object.values(source.doc.nodes).map((node) => [
      randomUUID(),
      { ...node, startsAt: move(node.startsAt) },
    ]),
  );

  const written = await createTripWith(header, userId, {
    intent: `Copied from ${source.doc.trip.title}`,
    ops: addAllOps({ trip: header, nodes }),
    author: "user",
    acceptedBy: userId,
    meta: { copiedFrom: tripId },
  });
  return written.ok ? { ok: true, tripId: written.tripId } : written;
}

/** The whole document as one patch: how a generated plan enters the log. */
export function addAllOps(doc: TripDoc): PatchOp[] {
  return Object.entries(doc.nodes).map(([id, node]) => ({
    op: "add" as const,
    path: `/nodes/${id}`,
    value: node,
  }));
}

export type TripView = {
  doc: TripDoc;
  head: string | null;
  seq: number;
  /** Everything wrong with the document as it stands, for the whole trip. */
  violations: Violation[];
};

/** The trip screen's read: the document at head, checked. */
export async function tripView(tripId: string): Promise<TripView | null> {
  const trip = await loadTrip(tripId);
  if (!trip) return null;

  const places = await placeFacts(placeIdsOf(trip.doc));
  return {
    doc: trip.doc,
    head: trip.headPatchId,
    seq: trip.seq,
    violations: validateDoc(trip.doc, {
      places,
      travel: straightLineTravel,
      author: "user",
    }),
  };
}

/**
 * Would these ops leave the trip coherent? A dry run of what `appendPatch`
 * checks, changing nothing: the replan preview, and the intervention card's
 * before-and-after.
 */
export async function previewPatch(
  tripId: string,
  ops: readonly PatchOp[],
  author: Author = "user",
): Promise<ProposalResult | null> {
  const trip = await loadTrip(tripId);
  if (!trip) return null;
  return checkOps(trip.doc, ops, author);
}

/**
 * The validator over a document already in hand, with the places it needs
 * looked up. `author` matters: an intervention may not introduce an error at
 * all, where a traveller's own edit is applied with warnings.
 */
export async function checkOps(
  doc: TripDoc,
  ops: readonly PatchOp[],
  author: Author,
): Promise<ProposalResult> {
  const places = await placeFacts([...placeIdsOf(doc), ...placeIdsInOps(ops)]);
  return validateProposal(doc, ops, {
    places,
    travel: straightLineTravel,
    author,
  });
}

export type RetimePreview =
  | {
      ok: true;
      /** The edit, then each later stop pushed: apply them as one patch. */
      ops: PatchOp[];
      pushed: Pushed[];
      /** The push would cross midnight or the trip's end, so none is offered. */
      overflow: boolean;
      /** Everything about time still wrong on the affected days once applied. */
      remaining: Violation[];
    }
  | { ok: false; reason: "not-found" | "no-such-stop" };

/**
 * An edit to one stop's time or length, with the pushes that make the day hold,
 * and what would still be wrong after them. A dry run: nothing is written, and
 * the traveller applies the ops through the ordinary patch route, as one change.
 */
export async function previewRetime(
  tripId: string,
  nodeId: string,
  edit: NodeEdit,
): Promise<RetimePreview> {
  const trip = await loadTrip(tripId);
  if (!trip) return { ok: false, reason: "not-found" };
  if (!trip.doc.nodes[nodeId]) return { ok: false, reason: "no-such-stop" };

  const places = await placeFacts(placeIdsOf(trip.doc));
  const ctx = { places, travel: straightLineTravel };
  // The traveller's own change of length takes the rest of their day with it.
  const out = retime(trip.doc, nodeId, edit, { ...ctx, follow: true });
  const checked = validateProposal(trip.doc, out.ops, {
    ...ctx,
    author: "user",
  });

  return {
    ok: true,
    ops: out.ops,
    pushed: out.pushed,
    overflow: out.overflow,
    // For a traveller's own edit nothing but a place they may not use blocks,
    // so this is the common case; the edit that does not apply has nothing to show.
    remaining: checked.ok ? checked.violations.filter(isTimeProblem) : [],
  };
}

/** The patch log, newest first. */
export function history(tripId: string): Promise<PatchRecord[]> {
  return patchHistory(tripId);
}

export type TripAccess =
  | { ok: true; trip: TripRef }
  | { ok: false; reason: "not-found" | "forbidden" };

/**
 * May this user act on this trip? The check every trip handler starts with. It
 * reads one row — owner and head — rather than projecting the whole document:
 * most callers only need to know whether to go on, and the ones that need the
 * document ask for it afterwards.
 */
export async function accessTrip(
  tripId: string,
  userId: string,
): Promise<TripAccess> {
  const trip = await loadTripRef(tripId);
  if (!trip) return { ok: false, reason: "not-found" };
  if (trip.userId !== userId) return { ok: false, reason: "forbidden" };
  return { ok: true, trip };
}
