import { isLocalTime } from "@car-rentals/core";
import { parseDateTime, type CalendarDateTime } from "@car-rentals/ui";

/** "2027-01-12T10:00" ↔ the value of a date and time picker. */
export const toPickerTime = (text: string) => (isLocalTime(text) ? parseDateTime(text) : null);
export const fromPickerTime = (value: CalendarDateTime | null) => value?.toString().slice(0, 16) ?? "";

export const TOO_EARLY = "This is too soon. Choose a later time";
