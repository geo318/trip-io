// A stop's time as the day editor's two fields hold it: text, and at times
// empty text, since a time field can be cleared while it is being changed.

/** An instant from a Tbilisi date and wall-clock time. */
export const instant = (date: string, hhmm: string): string =>
  new Date(`${date}T${hhmm}:00+04:00`).toISOString();

/** Whether both fields hold something a stop can have. */
export const validTiming = (hhmm: string, minutes: number): boolean =>
  /^([01]\d|2[0-3]):[0-5]\d$/.test(hhmm) &&
  Number.isInteger(minutes) &&
  minutes >= 5 &&
  minutes <= 720;
