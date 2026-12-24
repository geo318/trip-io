import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { accessTrip } from "@/bll/trip-document";
import { type TripScreen, tripScreen } from "@/bll/trip-screen";
import { type Day, getTrip, type Trip } from "@/data/trip";
import { tripModel } from "@/features/trip-model";
import { getAuth } from "@/infra/auth";
import { signInTo } from "@/lib/safe-next";

export type LoadedTrip = {
  screen: TripScreen;
  trip: Trip;
  userId: string;
};

/**
 * A trip read once per request, however many of its parts ask; null when
 * nobody is signed in. Someone else's trip is not found rather than forbidden,
 * so a trip's existence is not confirmed to a stranger.
 */
const readTrip = cache(async (tripId: string): Promise<LoadedTrip | null> => {
  // Postgres answers a malformed uuid with an error, not an empty result.
  if (!z.uuid().safeParse(tripId).success) notFound();

  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return null;

  const access = await accessTrip(tripId, session.user.id);
  if (!access.ok) notFound();

  const screen = await tripScreen(tripId);
  if (!screen) notFound();

  return { screen, trip: tripModel(screen), userId: session.user.id };
});

/**
 * A real trip for one of its pages, or the page's 404. Signed out, the
 * traveller is sent to sign in and brought back to `path`: a page knows its
 * own address, and one that does not say is brought back to the trip.
 */
export async function loadTrip(
  tripId: string,
  path = `/trips/${tripId}`,
): Promise<LoadedTrip> {
  const loaded = await readTrip(tripId);
  if (!loaded) redirect(signInTo(path));
  return loaded;
}

/**
 * A day of the trip from the URL: its index ("3"), "today", or nothing for
 * the trip's current day.
 */
export function pickDay(
  trip: Trip,
  wanted: string | undefined,
): Day | undefined {
  if (!wanted || wanted === "today") return trip.days[trip.currentDay - 1];
  return trip.days.find((d) => d.id === wanted);
}

/**
 * The trip as its header shows it — a name, a day, a number of sources — for
 * the chrome around its screens. The reference trip answers from its fixture;
 * a real one through the read the screen inside makes too, once. Null when
 * nobody is signed in: the screen sends them to sign in, since only it knows
 * where to bring them back to.
 */
export async function tripHeader(tripId: string): Promise<Trip | null> {
  return getTrip(tripId) ?? (await readTrip(tripId))?.trip ?? null;
}
