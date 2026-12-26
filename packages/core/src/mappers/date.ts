import type { TimeRange } from "@car-rentals/contracts";

const LOCALE = "en-IN";
/** The service runs in one Indian city, so server and browser always show the same time. */
const TIME_ZONE = "Asia/Kolkata";

const DATE = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, day: "numeric", month: "short", year: "numeric" });
const TIME = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit", hour12: true });

export function formatDate(utc: string): string {
  return DATE.format(new Date(utc));
}

export function formatTime(utc: string): string {
  return TIME.format(new Date(utc));
}

export function formatDateTime(utc: string): string {
  return `${formatDate(utc)}, ${formatTime(utc)}`;
}

/** Leaves out the second date when both are on the same day. */
export function formatRange({ start, end }: TimeRange): string {
  const sameDay = formatDate(start) === formatDate(end);
  return `${formatDateTime(start)} – ${sameDay ? formatTime(end) : formatDateTime(end)}`;
}
