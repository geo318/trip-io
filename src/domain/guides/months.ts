// Months as a sentence says them. A route's season is a set of months, often a
// run of them and sometimes one that goes over the new year.

const names = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const monthNumbers = names.map((_, i) => i + 1);

/** The name of a month, 1 to 12. */
export const monthName = (month: number): string => names[month - 1];

const next = (month: number) => (month % 12) + 1;

/** "May to October", "June, September and October", "November to May". */
export function monthsInWords(months: readonly number[]): string {
  const all = new Set(months);
  if (all.size === 12) return "all year";
  const starts = monthNumbers.filter(
    (m) => all.has(m) && !monthNumbers.some((p) => all.has(p) && next(p) === m),
  );
  const parts = starts.flatMap((start) => {
    const run = [start];
    for (let m = next(start); all.has(m); m = next(m)) run.push(m);
    return run.length > 2
      ? [`${monthName(run[0])} to ${monthName(run[run.length - 1])}`]
      : run.map(monthName);
  });
  return parts.length > 1
    ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`
    : (parts[0] ?? "");
}
