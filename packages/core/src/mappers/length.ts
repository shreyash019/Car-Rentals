const HOUR = 60;
const DAY = 24 * HOUR;

/** Lengths to choose from, in minutes: half hours up to one day, then whole days up to 30. */
export const LENGTHS: readonly number[] = [
  ...Array.from({ length: 48 }, (_, i) => (i + 1) * 30),
  ...Array.from({ length: 29 }, (_, i) => (i + 2) * DAY),
];
export const LONGEST = 30 * DAY;

/** e.g. "30 minutes", "1.5 hours" or "2 days". */
export function toLengthLabel(minutes: number): string {
  if (minutes < HOUR) return `${minutes} minutes`;
  if (minutes === DAY) return "24 hours (1 day)";
  if (minutes % DAY === 0) return `${minutes / DAY} days`;
  return `${minutes / HOUR} ${minutes === HOUR ? "hour" : "hours"}`;
}

/** e.g. "4 h 50 min". */
export function formatMinutes(minutes: number): string {
  const [hours, rest] = [Math.floor(minutes / HOUR), minutes % HOUR];
  return [hours > 0 && `${hours} h`, rest > 0 && `${rest} min`].filter(Boolean).join(" ");
}
