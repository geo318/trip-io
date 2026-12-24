// What Explore's filters are called. Plain values, so the screen (a client
// component) and its loading state (drawn on the server) read the same ones.

export const GROUPS = [
  ["heritage", "Heritage"],
  ["nature", "Nature"],
  ["food", "Food & wine"],
  ["culture", "Culture"],
  ["lodging", "Stay"],
] as const;

export const groupName = Object.fromEntries(GROUPS) as Record<string, string>;

export type TripRef = {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
};

/**
 * The traveller's trips, as far as the page knows them. "Not known yet" and
 * "could not be read" are not "signed out": only the last is a reason to send
 * someone to sign in.
 */
export type MyTrips =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "signed-out" }
  | { status: "ready"; trips: TripRef[] };

/** Where "Add to trip" leads, from what is known. */
export type AddStep =
  /** Read the trips first: nothing is known, or the last read failed. */
  | { go: "ask" }
  | { go: "sign-in" }
  /** No trip still to come: plan one. */
  | { go: "new" }
  | { go: "trip"; trip: TripRef }
  | { go: "choose"; trips: TripRef[] };

/** The trips not over yet. `today` is a YYYY-MM-DD date. */
export const currentTrips = (mine: MyTrips, today: string): TripRef[] =>
  mine.status === "ready"
    ? mine.trips.filter((t) => t.endsAt.slice(0, 10) >= today)
    : [];

export function addStep(mine: MyTrips, today: string): AddStep {
  if (mine.status === "signed-out") return { go: "sign-in" };
  if (mine.status !== "ready") return { go: "ask" };
  const trips = currentTrips(mine, today);
  if (trips.length === 0) return { go: "new" };
  return trips.length === 1
    ? { go: "trip", trip: trips[0] }
    : { go: "choose", trips };
}
