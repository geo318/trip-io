// What /new does when it comes into view. Next keeps a page mounted after the
// traveller leaves it and shows the same one again when they return, with its
// state as it was, so "arriving" happens many times to one component: with a
// new sentence from the landing page, back from a build that finished, or
// simply back to a conversation that is still going.

export type Arrival =
  /** A sentence from the landing page starts a conversation of its own. */
  | "ask"
  /** The conversation became a trip: begin again with an empty page. */
  | "clear"
  /** The first arrival in this tab's life of the page: read what it kept. */
  | "restore"
  /** Leave what is on the page as it is. */
  | "stay";

export function arrival({
  prompt,
  asked,
  first,
  kept,
  stored,
}: {
  /** The sentence the address carries, if any. */
  prompt: string | undefined;
  /** The one this page last sent, until the address let go of it. */
  asked: string | null;
  /** Nothing has happened on this page yet. */
  first: boolean;
  /** This page has put its conversation in the tab's storage. */
  kept: boolean;
  /** And it is there now: a finished build takes it out. */
  stored: boolean;
}): Arrival {
  if (prompt) return prompt === asked ? "stay" : "ask";
  if (first) return "restore";
  return kept && !stored ? "clear" : "stay";
}
