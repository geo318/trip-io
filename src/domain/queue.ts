// What goes first in the queue. The drain claims the job that has been due the
// longest (src/dal/jobs.ts), so a job is put ahead of a backlog by posting it
// as due long ago. The instants mean nothing beyond their order.

/** Someone is about to be woken, and the reason has a two-hour horizon. */
export const DUE_FIRST = new Date(0);

/** A briefing already written: one short request stands between it and its reader. */
export const DUE_SECOND = new Date(1_000);

/** A briefing to write. It is for half past seven; the news can be read after. */
export const DUE_THIRD = new Date(2_000);
