import { formatRange, isLocalTime, localToUtc, type HourlySearchForm } from "@car-rentals/core";
import { HOURLY_MODE } from "./search-modes";

const MINUTE_MS = 60_000;

/** The times of a link in words, e.g. "12 Jan 2027, 10:00 am – 2:00 pm". Undefined when they can't be used. */
export function toChosenTimes({ start, end }: { start: string; end: string }): string | undefined {
  if (!isLocalTime(start) || !isLocalTime(end) || start >= end) return undefined;
  return formatRange({ start: localToUtc(start), end: localToUtc(end) });
}

/** The time and the distance of an hourly link in words. Undefined when they can't be used. */
export function toChosenHours(form: HourlySearchForm): string | undefined {
  const search = HOURLY_MODE.parse(form);
  if (!search) return undefined;
  const start = localToUtc(search.start);
  const end = new Date(Date.parse(start) + search.minutes * MINUTE_MS).toISOString();
  return `${formatRange({ start, end })} · ${search.km} km`;
}
