import type { Centre, Deposit, SelfDriveBooking, TimeRange } from "@car-rentals/contracts";
import { utcToLocal } from "@car-rentals/core";
import { isActive } from "./availability";
import type { Database, DemoSettings } from "./database";

type Charge = Deposit["extraCharges"][number];

/** Fixed samples until centre staff enter real amounts (F11). */
const LATE_RETURN: Charge = { reason: "LATE_RETURN", amountPaise: 500_00 };
const SAMPLE_CHARGES: Record<DemoSettings["carReturn"], Charge[]> = {
  GOOD: [],
  // The late return itself puts OVERDUE in the timeline.
  LATE: [],
  LESS_FUEL: [{ reason: "MISSING_FUEL", amountPaise: 800_00 }],
  DAMAGED: [{ reason: "DAMAGE", amountPaise: 2_000_00 }],
  BADLY_DAMAGED: [{ reason: "DAMAGE", amountPaise: 6_000_00 }],
};

/** Charges found at the inspection. Together with the deduction they never use more than the deposit. */
export function toExtraCharges(booking: SelfDriveBooking, deposit: Deposit, carReturn: DemoSettings["carReturn"]): Charge[] {
  const wasLate = booking.timeline.some(({ state }) => state === "OVERDUE");
  let left = deposit.amountPaise - deposit.deductionPaise;
  return [...(wasLate ? [LATE_RETURN] : []), ...SAMPLE_CHARGES[carReturn]].flatMap((charge) => {
    const amountPaise = Math.min(charge.amountPaise, left);
    left -= amountPaise;
    return amountPaise > 0 ? [{ ...charge, amountPaise }] : [];
  });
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
