import type { CarRecord, Centre, Deposit, ExtraCharge, InspectCar, SelfDriveBooking, TimeRange } from "@car-rentals/contracts";
import { utcToLocal } from "@car-rentals/core";
import { isActive } from "./availability";
import type { Database, DemoSettings } from "./database";

const DAY_MS = 24 * 3_600_000;

/** Days that have started after the agreed time. */
function lateDays({ range, returned, timeline }: SelfDriveBooking): number {
  const lateMs = returned ? Date.parse(returned.at) - Date.parse(range.end) : 0;
  // The demo controls can make a car late before its time is over.
  const wasLate = timeline.some(({ state }) => state === "OVERDUE");
  return Math.max(wasLate ? 1 : 0, Math.ceil(lateMs / DAY_MS));
}

const missingEighths = ({ handover, returned }: SelfDriveBooking) =>
  handover && returned ? Math.max(0, handover.fuelEighths - returned.fuelEighths) : 0;

/** Charges found at the inspection. Together with the deduction they never use more than the deposit. */
export function toExtraCharges(booking: SelfDriveBooking, deposit: Deposit, damage: InspectCar["damage"]): ExtraCharge[] {
  const { latePerDayPaise, fuelPerEighthPaise } = booking.returnFees;
  const perUnit = (reason: ExtraCharge["reason"], quantity: number, unitPricePaise: number): ExtraCharge[] =>
    quantity > 0 ? [{ reason, quantity, unitPricePaise, amountPaise: quantity * unitPricePaise }] : [];
  const all: ExtraCharge[] = [
    ...perUnit("LATE_RETURN", lateDays(booking), latePerDayPaise),
    ...perUnit("MISSING_FUEL", missingEighths(booking), fuelPerEighthPaise),
    ...(damage ? [{ reason: "DAMAGE" as const, ...damage }] : []),
  ];
  let left = deposit.amountPaise - deposit.deductionPaise;
  return all.flatMap((charge) => {
    const amountPaise = Math.min(charge.amountPaise, left);
    left -= amountPaise;
    return amountPaise > 0 ? [{ ...charge, amountPaise }] : [];
  });
}

// --- Samples, for bookings that no centre staff has touched ---

const SAMPLE_KM = 24_350;

export const sampleHandover = (at: string): CarRecord => ({ at, km: SAMPLE_KM, fuelEighths: 8, photos: ["sample-front.jpg", "sample-back.jpg"] });

export const sampleReturn = (handover: CarRecord, carReturn: DemoSettings["carReturn"], at: string): CarRecord => ({
  at,
  km: handover.km + 180,
  fuelEighths: Math.max(0, handover.fuelEighths - (carReturn === "LESS_FUEL" ? 2 : 0)),
  photos: ["sample-front-after.jpg", "sample-back-after.jpg"],
});

export function sampleDamage(carReturn: DemoSettings["carReturn"]): InspectCar["damage"] {
  if (carReturn === "DAMAGED") return { amountPaise: 2_000_00, note: "Scratches on the left door." };
  return carReturn === "BADLY_DAMAGED" ? { amountPaise: 6_000_00, note: "The front bumper and one light are broken." } : null;
}

/** Cars are handed over and taken back only while the centre is open. */
export function isOpenFor({ opensAt, closesAt }: Centre, { start, end }: TimeRange): boolean {
  return [start, end].every((utc) => {
    const time = utcToLocal(utc).slice(11);
    return time >= opensAt && time <= closesAt;
  });
}

const YEAR_MS = 365 * 24 * 3_600_000;

/** When a car is taken from now on, by bookings or by its partner. Nobody knows when an overdue car comes back, so it is taken for a year. */
export function toBusyTimes(db: Database, vehicleId: string, now: Date): TimeRange[] {
  const booked = db.bookings
    .filter((b) => b.vehicleId === vehicleId && isActive(b))
    .map(({ state, range }) => (state === "OVERDUE" ? { start: range.start, end: new Date(now.getTime() + YEAR_MS).toISOString() } : range));
  return [...booked, ...db.blockedTimes.filter((b) => b.vehicleId === vehicleId).map((b) => b.range)]
    .filter(({ end }) => Date.parse(end) > now.getTime())
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}
