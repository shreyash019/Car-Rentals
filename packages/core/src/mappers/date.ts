import type { TimeRange } from "@car-rentals/contracts";

const LOCALE = "en-IN";
/** The service runs in one Indian city, so server and browser always show the same time. */
const TIME_ZONE = "Asia/Kolkata";

const DATE = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, day: "numeric", month: "short", year: "numeric" });
const TIME = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit", hour12: true });

export function formatDate(utc: string): string {
  return DATE.format(new Date(utc));
}

const DAY_MONTH = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, day: "numeric", month: "short" });

/** Without the year, e.g. "22 Dec". */
export const formatDay = (utc: string): string => DAY_MONTH.format(new Date(utc));

/** e.g. "9:00 am". Safari writes "9:00 AM", sometimes with another kind of space. */
export function formatTime(utc: string): string {
  return TIME.format(new Date(utc)).replace(/\s/g, " ").toLowerCase();
}

export function formatDateTime(utc: string): string {
  return `${formatDate(utc)}, ${formatTime(utc)}`;
}

/** Leaves out the second date when both are on the same day. */
export function formatRange({ start, end }: TimeRange): string {
  const sameDay = formatDate(start) === formatDate(end);
  return `${formatDateTime(start)} – ${sameDay ? formatTime(end) : formatDateTime(end)}`;
}

// India has one time zone and no summer time, so the offset is always the same.
const OFFSET = "+05:30";
const OFFSET_MS = 5.5 * 3_600_000;

/** "2027-01-12T10:00" in the city → UTC. */
export function localToUtc(local: string): string {
  return new Date(`${local}:00${OFFSET}`).toISOString();
}

/** UTC → "2027-01-12T10:00" in the city. */
export function utcToLocal(utc: string): string {
  return new Date(Date.parse(utc) + OFFSET_MS).toISOString().slice(0, 16);
}
