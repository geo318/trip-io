import { sql } from "drizzle-orm";
import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { id, tstz } from "./columns.ts";

export const job = pgTable(
  "job",
  {
    id: id(),
    kind: text("kind").notNull(),
    payload: jsonb("payload").notNull(),
    // When it was posted. `run_after` cannot say how long a job has waited: a
    // retry moves it forward, and a job posted to go first has one in 1970.
    createdAt: tstz("created_at"),
    runAfter: tstz("run_after"),
    attempts: integer("attempts").notNull().default(0),
    lockedAt: timestamp("locked_at", { withTimezone: true }),
    lockedBy: text("locked_by"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    error: text("error"),
  },
  (t) => [
    // The drain claims unfinished jobs in the order they fall due; a partial
    // index keeps that scan off the completed-job backlog. It covers locked rows
    // too, because the claim also takes jobs whose lock has expired and Postgres
    // only uses a partial index when the query implies its condition.
    index("job_claimable_idx")
      .on(t.runAfter)
      .where(sql`${t.completedAt} is null`),
  ],
);
