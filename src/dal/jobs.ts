import { sql } from "drizzle-orm";
import { db, type Queryable } from "./client.ts";

// The queue, as a table. No Redis: at this size a Postgres row plus
// `SKIP LOCKED` is the whole of it, and it inherits transactions, backups and
// one connection string from the database we already run.
//
// It exists because a cron handler must never call a model. Vercel kills a
// function at 800s, judging is N model calls against a backlog whose size we do
// not control, and a run that dies at the ceiling saves no partial progress.
// So cron enqueues, and the drain handler does as much as it can in the time it
// has — the next minute's invocation continues from where it stopped.

export type Job = {
  id: string;
  kind: string;
  payload: unknown;
  attempts: number;
};

/**
 * A worker that dies mid-job leaves its lock behind. Anything held longer than
 * this is assumed dead and reclaimable: comfortably past the 300s the drain's
 * function is allowed, short enough that a judge job is not stranded for an afternoon.
 */
const LOCK_TIMEOUT = "10 minutes";

/** After this many failures a job stops costing money and starts being evidence. */
export const MAX_ATTEMPTS = 5;

/**
 * How many times a job may be started. A handler that throws is stopped at
 * `MAX_ATTEMPTS` by `fail`; this is for one that kills its worker, which never
 * gets as far as `fail` and would otherwise be started again for ever.
 *
 * The kinds in `spared` get one start more. They have something plainer to do
 * on their last attempt than fail, and a worker that died during it has not
 * done it yet.
 */
const startLimit = (spared: readonly string[]) =>
  spared.length === 0
    ? sql`${MAX_ATTEMPTS}::int`
    : sql`CASE WHEN kind IN (${sql.join(
        spared.map((k) => sql`${k}`),
        sql`, `,
      )}) THEN ${MAX_ATTEMPTS + 1}::int ELSE ${MAX_ATTEMPTS}::int END`;

export async function enqueue(
  kind: string,
  payload: unknown,
  runAfter?: Date,
  conn: Queryable = db,
): Promise<string> {
  const rows = await conn.execute(sql`
    INSERT INTO job (kind, payload, run_after)
    VALUES (${kind}, ${JSON.stringify(payload)}::jsonb,
            ${runAfter ? runAfter.toISOString() : sql`now()`})
    RETURNING id
  `);
  return rows.rows[0].id as string;
}

/**
 * Claim up to `limit` due jobs. One statement, so it needs no transaction of
 * its own: `SKIP LOCKED` is what makes overlapping drain invocations safe, and
 * two workers racing simply take different rows. Jobs that have been started
 * as often as they may be are left for `buryAbandoned`.
 */
export async function claim(
  limit: number,
  worker: string,
  spared: readonly string[] = [],
): Promise<Job[]> {
  const rows = await db.execute(sql`
    UPDATE job SET locked_at = now(), locked_by = ${worker},
                   attempts = attempts + 1
    WHERE id IN (
      SELECT id FROM job
      WHERE completed_at IS NULL
        AND run_after <= now()
        AND (locked_at IS NULL OR locked_at < now() - ${LOCK_TIMEOUT}::interval)
        AND attempts < ${startLimit(spared)}
      ORDER BY run_after
      FOR UPDATE SKIP LOCKED
      LIMIT ${limit}
    )
    RETURNING id, kind, payload, attempts
  `);
  return rows.rows.map((r) => ({
    id: r.id as string,
    kind: r.kind as string,
    payload: r.payload,
    attempts: r.attempts as number,
  }));
}

/**
 * Give up on jobs whose worker died on the last start they had. The row is kept
 * like any other dead job's, with whatever error an earlier attempt left.
 */
export async function buryAbandoned(
  spared: readonly string[] = [],
): Promise<number> {
  const rows = await db.execute(sql`
    UPDATE job SET
      locked_at = NULL,
      locked_by = NULL,
      completed_at = now(),
      error = concat_ws(E'\\nBefore that: ',
        'The worker died ' || attempts || ' times without finishing.', error)
    WHERE completed_at IS NULL
      AND locked_at < now() - ${LOCK_TIMEOUT}::interval
      AND attempts >= ${startLimit(spared)}
    RETURNING id
  `);
  return rows.rows.length;
}

/**
 * Put back jobs that were claimed and never started, as they were: claiming
 * counted an attempt they did not have, and five of those would give up on work
 * nobody had tried. Only this worker's own, in case a lock has since expired
 * and someone else holds the job.
 */
export async function release(
  ids: readonly string[],
  worker: string,
): Promise<void> {
  if (ids.length === 0) return;
  await db.execute(sql`
    UPDATE job SET locked_at = NULL, locked_by = NULL, attempts = attempts - 1
    WHERE locked_by = ${worker} AND completed_at IS NULL
      AND id IN (${sql.join(
        ids.map((id) => sql`${id}::uuid`),
        sql`, `,
      )})
  `);
}

export async function complete(id: string): Promise<void> {
  await db.execute(sql`
    UPDATE job SET completed_at = now(), locked_at = NULL, locked_by = NULL,
                   error = NULL
    WHERE id = ${id}
  `);
}

/**
 * Release a failed job for another try, backing off exponentially, or give up
 * and keep the row. A dead job is never deleted: the error is the only record
 * of what the pipeline could not do.
 */
export async function fail(id: string, error: string): Promise<void> {
  const message = error.slice(0, 2000);
  await db.execute(sql`
    UPDATE job SET
      locked_at = NULL,
      locked_by = NULL,
      error = ${message},
      completed_at = CASE WHEN attempts >= ${MAX_ATTEMPTS} THEN now() ELSE NULL END,
      run_after = now() + (power(2, least(attempts, 6)) * interval '1 minute')
    WHERE id = ${id}
  `);
}

export type QueueDepth = {
  kind: string;
  /** Not finished, whether due yet or backing off from a failure. */
  waiting: number;
  due: number;
  /** When the longest-waiting due job was posted. Null with none due. */
  oldestDueAt: string | null;
  /** Given up on in the last seven days. */
  dead: number;
};

/** What the drain is behind on, and what it gave up on. Read by /ops, and by you. */
export async function queueDepth(): Promise<QueueDepth[]> {
  const rows = await db.execute(sql`
    SELECT * FROM (
      SELECT kind,
             count(*) FILTER (WHERE completed_at IS NULL)::int AS waiting,
             count(*) FILTER (WHERE completed_at IS NULL AND run_after <= now())::int AS due,
             min(created_at) FILTER (WHERE completed_at IS NULL AND run_after <= now()) AS oldest_due_at,
             -- Finishing clears the error, so one that is left is a job that
             -- never finished.
             count(*) FILTER (WHERE completed_at > now() - interval '7 days'
                                AND error IS NOT NULL)::int AS dead
      FROM job
      GROUP BY kind
    ) k
    WHERE waiting > 0 OR dead > 0
    ORDER BY kind
  `);
  return rows.rows.map((r) => ({
    kind: r.kind as string,
    waiting: r.waiting as number,
    due: r.due as number,
    oldestDueAt: r.oldest_due_at
      ? new Date(r.oldest_due_at as string).toISOString()
      : null,
    dead: r.dead as number,
  }));
}

/**
 * Forget jobs that finished long enough ago that nobody will ask. Dead ones are
 * kept: the error is the only record of what the pipeline could not do.
 */
export async function pruneJobs(olderThan: Date): Promise<number> {
  const rows = await db.execute(sql`
    DELETE FROM job
    WHERE completed_at < ${olderThan.toISOString()}::timestamptz
      AND error IS NULL
    RETURNING id
  `);
  return rows.rows.length;
}
