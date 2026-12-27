import type { Booking, TimeRange, Vehicle } from "@car-rentals/contracts";
import type { Database } from "./database";

/** Time kept free before each booking, for cleaning and travel. */
export const BUFFER_MS = 60 * 60_000;

const RELEASED: ReadonlySet<Booking["state"]> = new Set([
  "NO_DRIVER_FOUND",
  "CANCELLED",
  "EXPIRED",
  "NO_SHOW",
  "RETURNED",
  "INSPECTED",
  "COMPLETED",
]);

/** True while the booking keeps its car and driver. */
export function isActive(booking: Booking): boolean {
  return !RELEASED.has(booking.state);
}

/** True when the ranges overlap, or are closer together than the buffer. */
export function clashes(a: TimeRange, b: TimeRange): boolean {
  return Date.parse(a.start) < Date.parse(b.end) + BUFFER_MS && Date.parse(b.start) < Date.parse(a.end) + BUFFER_MS;
}

/** An overdue car isn't back yet, so it stays taken whatever its booked end time says. */
function blocks(booking: Booking, range: TimeRange): boolean {
  if (!isActive(booking)) return false;
  return booking.state === "OVERDUE" ? Date.parse(range.end) > Date.parse(booking.range.start) : clashes(booking.range, range);
}

/** Customers see a car only when it and its partner are approved, and the partner isn't blocked. */
export const isListed = (db: Database, vehicle: Vehicle) =>
  vehicle.state === "APPROVED" && db.partners.some((p) => p.id === vehicle.partnerId && p.state === "APPROVED" && !p.blockedReason);

export const overlaps = (a: TimeRange, b: TimeRange) => Date.parse(a.start) < Date.parse(b.end) && Date.parse(b.start) < Date.parse(a.end);

export function isVehicleFree({ bookings, blockedTimes }: Database, vehicleId: string, range: TimeRange, exceptBookingId?: string) {
  return (
    !bookings.some((b) => b.vehicleId === vehicleId && b.id !== exceptBookingId && blocks(b, range)) &&
    !blockedTimes.some((b) => b.vehicleId === vehicleId && overlaps(b.range, range))
  );
}

export function isDriverFree(bookings: Booking[], driverId: string, range: TimeRange, exceptBookingId?: string) {
  return !bookings.some(
    (b) => b.mode !== "SELF_DRIVE" && b.driverId === driverId && b.id !== exceptBookingId && blocks(b, range),
  );
}
