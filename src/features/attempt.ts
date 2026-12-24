// A request that never got an answer — offline, a dropped connection — rejects
// instead of returning a status. Inside a transition React throws that again as
// it renders, which replaces the whole page with an error screen and whatever
// was typed with it. So a transition asks through here, and says so in place.

/** What a control says when its request never got an answer. */
export const UNREACHED =
  "I couldn’t reach the server. Check your connection and try again.";

/** The answer, or null when none came: no request made this way ever rejects. */
export async function attempt<T>(request: () => Promise<T>): Promise<T | null> {
  try {
    return await request();
  } catch {
    return null;
  }
}
