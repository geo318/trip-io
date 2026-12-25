// Why an alert's answer was not taken, in words. The card and the alert's own
// page both answer the same intervention, so they say the same thing.

const REFUSALS: Record<string, string> = {
  "already-answered": "This was already answered on another device.",
  "no-longer-applies":
    "Your plan has changed since this was suggested, so it can’t be applied as it was.",
  "nothing-to-apply": "There’s nothing to apply here.",
};

/** The API's error body for a refused answer, as a sentence. */
export function answerRefusal(body: unknown): string {
  const { error, messages } = (body ?? {}) as {
    error?: string;
    messages?: string[];
  };
  return (
    messages?.[0] ??
    REFUSALS[error ?? ""] ??
    "That didn’t go through. Try again in a moment."
  );
}
