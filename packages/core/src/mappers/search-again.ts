import type { Booking } from "@car-rentals/contracts";
import type { CabSearchForm, HourlySearchForm, SelfDriveSearchForm } from "../forms/search";
import { utcToLocal } from "./date";
import { LENGTHS, LONGEST } from "./length";

const MINUTE_MS = 60_000;

/** The search that led to a booking, ready to fill the form again. */
export type SearchAgain =
  | { mode: "CAB"; form: CabSearchForm }
  | { mode: "HOURLY"; form: HourlySearchForm }
  | { mode: "SELF_DRIVE"; form: SelfDriveSearchForm };

export function toSearchAgain(booking: Booking): SearchAgain {
  const { start, end } = booking.range;
  switch (booking.mode) {
    case "CAB":
      return { mode: "CAB", form: { pickup: booking.pickup.id ?? "", drop: booking.drop.id ?? "" } };
    case "HOURLY": {
      const booked = (Date.parse(end) - Date.parse(start)) / MINUTE_MS;
      return {
        mode: "HOURLY",
        form: {
          pickup: booking.pickup.id ?? "",
          start: utcToLocal(start),
          // An extended booking can have a length that isn't in the list, such as 2 days and 4 hours.
          minutes: String(LENGTHS.find((minutes) => minutes >= booked) ?? LONGEST),
          km: String(booking.expectedKm),
        },
      };
    }
    case "SELF_DRIVE":
      return { mode: "SELF_DRIVE", form: { centre: booking.centreId, start: utcToLocal(start), end: utcToLocal(end) } };
  }
}
