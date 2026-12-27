import type { Booking, EarningAmounts, Payment, Payout } from "@car-rentals/contracts";
import { localToUtc, utcToLocal } from "@car-rentals/core";
import type { Database } from "./database";
import { owedPaise } from "./hourly";
import { findDeposit, findPayment } from "./lifecycle";

const DAY_MS = 24 * 3_600_000;

/** Tax goes to the state, and the deposit is not income. */
const NOT_INCOME = new Set(["TAX", "SECURITY_DEPOSIT"]);
const NOTHING_EARNED: ReadonlySet<Booking["state"]> = new Set(["CANCELLED", "EXPIRED", "NO_DRIVER_FOUND"]);

/** What the partner gets for a booking. An estimate until `findEarnedAt` has a time. */
export function toEarningAmounts(db: Database, booking: Booking): EarningAmounts | undefined {
  if (NOTHING_EARNED.has(booking.state)) return undefined;
  const price = (booking.mode === "HOURLY" && booking.finalBill?.price) || booking.price;
  const basePaise = price.lines.filter((l) => !NOT_INCOME.has(l.code)).reduce((sum, l) => sum + l.amountPaise, 0);
  const feePaise = Math.round((basePaise * db.platformFeeBps) / 10_000);
  const extraChargesPaise = findDeposit(db, booking)?.extraChargesPaise ?? 0;
  return { basePaise, feePaise, extraChargesPaise, amountPaise: basePaise - feePaise + extraChargesPaise };
}

const isPaid = (payment: Payment | undefined): payment is Payment =>
  payment?.state === "SUCCEEDED" || payment?.state === "PARTIALLY_REFUNDED";

/** When the booking was over and everything was paid. Undefined until then. */
export function findEarnedAt(db: Database, booking: Booking): string | undefined {
  // The customer who never came pays for the rental.
  if (booking.state !== "COMPLETED" && booking.state !== "NO_SHOW") return undefined;
  const needed = [findPayment(db, booking)];
  if (booking.mode === "HOURLY" && owedPaise(booking) > 0) needed.push(db.payments.find((p) => p.id === booking.extraPaymentId));
  const paid = needed.filter(isPaid);
  if (paid.length < needed.length) return undefined;
  const times = [...booking.timeline.map((t) => t.at), ...paid.map((p) => p.updatedAt)];
  return new Date(Math.max(...times.map((t) => Date.parse(t)))).toISOString();
}

/** What the driver gets from the partner for a trip. Undefined when it earns nothing. */
export function toDriverShare(db: Database, booking: Booking): number | undefined {
  const amounts = booking.mode === "SELF_DRIVE" ? undefined : toEarningAmounts(db, booking);
  return amounts && Math.round((amounts.amountPaise * db.driverShareBps) / 10_000);
}

/** A driver has earned the money when the trip is finished, even if the customer pays later. */
export const findFinishedAt = (booking: Booking): string | undefined => (booking.state === "COMPLETED" ? booking.timeline.at(-1)?.at : undefined);

/** Start of the week in the city: Monday, 00:00. */
function weekStart(utc: string): string {
  const day = Date.parse(`${utcToLocal(utc).slice(0, 10)}T00:00:00.000Z`);
  const daysSinceMonday = (new Date(day).getUTCDay() + 6) % 7;
  return localToUtc(`${new Date(day - daysSinceMonday * DAY_MS).toISOString().slice(0, 10)}T00:00`);
}

/** One payout for each week with earnings, paid on the Monday after it. */
export function toPayouts(earnings: { earnedAt: string; amountPaise: number }[], now: Date): Payout[] {
  const weeks = new Map<string, number>();
  for (const { earnedAt, amountPaise } of earnings) {
    const start = weekStart(earnedAt);
    weeks.set(start, (weeks.get(start) ?? 0) + amountPaise);
  }
  return [...weeks]
    .sort(([a], [b]) => Date.parse(b) - Date.parse(a))
    .map(([start, amountPaise]) => {
      const end = new Date(Date.parse(start) + 7 * DAY_MS).toISOString();
      const state = Date.parse(end) <= now.getTime() ? "PAID" : "PLANNED";
      return { id: `payout-${utcToLocal(start).slice(0, 10)}`, range: { start, end }, amountPaise, state, payAt: end };
    });
}
