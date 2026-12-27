import type { Extension, HourlyBooking } from "@car-rentals/contracts";
import { isDriverFree, isVehicleFree } from "./availability";
import type { Database, DemoSettings } from "./database";
import { fail } from "./errors";
import { hoursOf, repriceHourly } from "./pricing";

const STEP_MS = 30 * 60_000;
const MAX_HOURS = 30 * 24;
const EXTENDABLE: ReadonlySet<HourlyBooking["state"]> = new Set(["CONFIRMED", "DRIVER_ASSIGNED", "IN_PROGRESS"]);

/** What a later end would cost, at the rates of the booking. Fails when it isn't possible. */
export function planExtension(db: Database, booking: HourlyBooking, end: string): Extension {
  if (!EXTENDABLE.has(booking.state)) fail("INVALID_STATE", "This booking can't be extended now");
  const range = { start: booking.range.start, end };
  const extraMs = Date.parse(end) - Date.parse(booking.range.end);
  if (extraMs <= 0 || extraMs % STEP_MS !== 0 || hoursOf(range) > MAX_HOURS) {
    fail("VALIDATION_FAILED", "Choose a later end in 30-minute steps, up to 30 days in total");
  }
  const isFree =
    isVehicleFree(db, booking.vehicleId, range, booking.id) &&
    (!booking.driverId || isDriverFree(db.bookings, booking.driverId, range, booking.id));
  if (!isFree) fail("EXTENSION_UNAVAILABLE", "The car or the driver has another booking");
  const price = repriceHourly(booking.price, booking.expectedKm, hoursOf(range));
  return { bookingId: booking.id, end, price, extraPaise: price.totalPaise - booking.price.totalPaise };
}

/** Real use compared with the booking. Fixed samples, chosen in the demo panel, because nobody waits for hours in a demo. */
const SAMPLE_USE: Record<DemoSettings["tripEnd"], { minutes: number; km: number }> = {
  ON_TIME: { minutes: 0, km: 0 },
  EARLY: { minutes: -50, km: -10 },
  LATE: { minutes: 50, km: 10 },
};

/** `reportedKm`: from the driver. Without it, the km are a sample too. */
export function toFinalBill(
  booking: HourlyBooking,
  paidPaise: number,
  tripEnd: DemoSettings["tripEnd"],
  reportedKm?: number,
): NonNullable<HourlyBooking["finalBill"]> {
  const sample = SAMPLE_USE[tripEnd];
  const usedMinutes = Math.max(1, hoursOf(booking.range) * 60 + sample.minutes);
  const usedKm = reportedKm ?? Math.max(1, booking.expectedKm + sample.km);
  const chargedHours = Math.ceil(usedMinutes / 30) / 2;
  const price = repriceHourly(booking.price, usedKm, chargedHours);
  return { usedMinutes, usedKm, price, paidPaise, differencePaise: price.totalPaise - paidPaise };
}

/** What the customer still has to pay after an hourly trip. 0 when there is nothing. */
export const owedPaise = ({ finalBill }: Pick<HourlyBooking, "finalBill">) => Math.max(0, finalBill?.differencePaise ?? 0);
