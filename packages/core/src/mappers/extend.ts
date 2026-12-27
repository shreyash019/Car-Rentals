import type { Booking, BookingState, Extension } from "@car-rentals/contracts";
import { formatDateTime } from "./date";
import { LENGTHS, LONGEST, toLengthLabel } from "./length";
import { formatPaise } from "./money";
import { toPriceView, type PriceView } from "./price";

const MINUTE_MS = 60_000;
/** From the payment until the trip ends. */
const EXTENDABLE: ReadonlySet<BookingState> = new Set(["CONFIRMED", "DRIVER_ASSIGNED", "IN_PROGRESS"]);

/** `id` is the new end (UTC), so choosing the same one twice never adds time twice. */
export type ExtendOption = { id: string; label: string };

/**
 * How much longer an hourly booking can get. Empty when it can't be extended now.
 * For showing the right screen. The backend decides whether the car and the driver are free.
 */
export function toExtendOptions({ mode, state, range }: Booking): ExtendOption[] {
  if (mode !== "HOURLY" || !EXTENDABLE.has(state)) return [];
  const endMs = Date.parse(range.end);
  const booked = (endMs - Date.parse(range.start)) / MINUTE_MS;
  return LENGTHS.filter((extra) => booked + extra <= LONGEST).map((extra) => ({
    id: new Date(endMs + extra * MINUTE_MS).toISOString(),
    label: toLengthLabel(extra),
  }));
}

export type ExtensionView = {
  /** e.g. "1 Feb 2027, 4:00 pm". */
  end: string;
  /** How much the estimate grows, e.g. "₹500". */
  extra: string;
  /** New estimate for the whole booking. */
  price: PriceView;
};

export const toExtensionView = ({ end, extraPaise, price }: Extension): ExtensionView => ({
  end: formatDateTime(end),
  extra: formatPaise(extraPaise),
  price: toPriceView(price),
});
