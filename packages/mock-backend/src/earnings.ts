import { MONEY_WEEKS, type Booking, type EarningAmounts, type MoneyTotals, type MoneyWeek, type Payee, type Payment, type Payout, type PlatformEarnings } from "@car-rentals/contracts";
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

const sum = <T>(items: readonly T[], toPaise: (item: T) => number) => items.reduce((total, item) => total + toPaise(item), 0);

/** Money and when it was earned. */
type Item = { at: string; paidPaise: number; pendingPaise: number };
const fromPayout = ({ range, amountPaise, state }: Payout): Item => ({
  at: range.start,
  paidPaise: state === "PAID" ? amountPaise : 0,
  pendingPaise: state === "PLANNED" ? amountPaise : 0,
});

/** The latest weeks, oldest first, with this week at the end. */
function toWeeks(items: Item[], now: Date): MoneyWeek[] {
  const thisWeek = Date.parse(weekStart(now.toISOString()));
  return Array.from({ length: MONEY_WEEKS }, (_, i) => {
    const start = thisWeek - (MONEY_WEEKS - 1 - i) * 7 * DAY_MS;
    const end = start + 7 * DAY_MS;
    const inWeek = items.filter(({ at }) => Date.parse(at) >= start && Date.parse(at) < end);
    return {
      range: { start: new Date(start).toISOString(), end: new Date(end).toISOString() },
      paidPaise: sum(inWeek, (item) => item.paidPaise),
      pendingPaise: sum(inWeek, (item) => item.pendingPaise),
    };
  });
}

function toTotals(items: Item[]): MoneyTotals {
  const [paidPaise, pendingPaise] = [sum(items, (item) => item.paidPaise), sum(items, (item) => item.pendingPaise)];
  return { earnedPaise: paidPaise + pendingPaise, paidPaise, pendingPaise };
}

/** Totals and weeks of someone who is paid every week. */
export function toPaidWeekly(payouts: Payout[], now: Date): { totals: MoneyTotals; weeks: MoneyWeek[] } {
  const items = payouts.map(fromPayout);
  return { totals: toTotals(items), weeks: toWeeks(items, now) };
}

function toPayee({ id, name }: { id: string; name: string }, payouts: Payout[]): Payee {
  const { paidPaise, pendingPaise } = toTotals(payouts.map(fromPayout));
  // Newest first, so the last planned one comes next.
  return { id, name, paidPaise, owedPaise: pendingPaise, payAt: payouts.findLast((p) => p.state === "PLANNED")?.payAt };
}

/** Who has to be paid comes first. */
const byDebt = (a: Payee, b: Payee) => b.owedPaise - a.owedPaise || b.paidPaise - a.paidPaise;
const hasMoney = ({ paidPaise, owedPaise }: Payee) => paidPaise + owedPaise > 0;

function driverPayouts(db: Database, driverId: string, now: Date): Payout[] {
  const earned = db.bookings.flatMap((booking) => {
    if (booking.mode === "SELF_DRIVE" || booking.driverId !== driverId) return [];
    const [earnedAt, amountPaise] = [findFinishedAt(booking), toDriverShare(db, booking)];
    return earnedAt && amountPaise !== undefined ? [{ earnedAt, amountPaise }] : [];
  });
  return toPayouts(earned, now);
}

/** What a partner pays to each driver. */
export const toDriverPayees = (db: Database, partnerId: string, now: Date): Payee[] =>
  db.drivers
    .filter((driver) => driver.partnerId === partnerId)
    .map((driver) => toPayee(driver, driverPayouts(db, driver.id, now)))
    .filter(hasMoney)
    .sort(byDebt);

/** Totals for a partner, from the bookings of their cars. */
export function toPartnerMoney(db: Database, bookings: Booking[]) {
  const items = bookings.flatMap((booking) => {
    const amounts = toEarningAmounts(db, booking);
    return amounts ? [{ amounts, driverPaise: (booking.mode !== "SELF_DRIVE" && booking.driverId && toDriverShare(db, booking)) || 0, isEarned: findEarnedAt(db, booking) !== undefined }] : [];
  });
  const earned = items.filter((item) => item.isEarned);
  const driversPaise = sum(earned, (item) => item.driverPaise);
  const feePaise = sum(earned, ({ amounts }) => amounts.feePaise);
  const amountPaise = sum(earned, ({ amounts }) => amounts.amountPaise);
  return {
    split: { totalPaise: feePaise + amountPaise, keptPaise: amountPaise - driversPaise, driversPaise, feePaise },
    expectedPaise: sum(items.filter((item) => !item.isEarned), ({ amounts }) => amounts.amountPaise),
  };
}

/** What the customer still has to pay for a finished booking. */
function toUnpaidPaise(db: Database, booking: Booking): number {
  if (booking.state !== "COMPLETED" || findEarnedAt(db, booking)) return 0;
  return booking.mode === "HOURLY" ? owedPaise(booking) : booking.price.totalPaise;
}

/** Money of the whole platform. */
export function toPlatformEarnings(db: Database, now: Date): PlatformEarnings {
  const over = db.bookings.flatMap((booking) => {
    const amounts = toEarningAmounts(db, booking);
    const endedAt = booking.timeline.at(-1)?.at;
    if (!amounts || !endedAt || (booking.state !== "COMPLETED" && booking.state !== "NO_SHOW")) return [];
    return [{ booking, amounts, endedAt, earnedAt: findEarnedAt(db, booking) }];
  });
  const paid = over.filter((item) => item.earnedAt !== undefined);
  const fees = over.map(({ amounts, endedAt, earnedAt }): Item => ({
    at: earnedAt ?? endedAt,
    paidPaise: earnedAt ? amounts.feePaise : 0,
    pendingPaise: earnedAt ? 0 : amounts.feePaise,
  }));

  const feePaise = sum(paid, ({ amounts }) => amounts.feePaise);
  const partnersPaise = sum(paid, ({ amounts }) => amounts.amountPaise);
  // Someone who never came gets the whole deposit back.
  const depositKeptPaise = sum(paid, ({ booking }) => (booking.state === "COMPLETED" ? (findDeposit(db, booking)?.deductionPaise ?? 0) : 0));
  const taxPaise = sum(paid, ({ booking }) => {
    const price = (booking.mode === "HOURLY" && booking.finalBill?.price) || booking.price;
    return sum(price.lines.filter((line) => line.code === "TAX"), (line) => line.amountPaise);
  });

  const partners = db.partners
    .map((partner) => {
      const earned = paid.flatMap(({ booking, amounts, earnedAt }) =>
        earnedAt && db.vehicles.some((v) => v.id === booking.vehicleId && v.partnerId === partner.id) ? [{ earnedAt, amountPaise: amounts.amountPaise }] : [],
      );
      return toPayee(partner, toPayouts(earned, now));
    })
    .filter(hasMoney)
    .sort(byDebt);
  const owedToPartners = sum(partners, (partner) => partner.owedPaise);
  const refundsPaise = sum(
    db.deposits.filter((d) => d.state === "REFUND_PENDING"),
    (d) => d.amountPaise - d.deductionPaise - d.extraChargesPaise,
  );

  return {
    feeBps: db.platformFeeBps,
    totals: toTotals(fees),
    weeks: toWeeks(fees, now),
    split: { totalPaise: feePaise + depositKeptPaise + partnersPaise + taxPaise, feePaise, depositKeptPaise, partnersPaise, taxPaise },
    // The demo has no payments of tax, so all of it is still to pay.
    owed: { totalPaise: owedToPartners + taxPaise + refundsPaise, partnersPaise: owedToPartners, taxPaise, refundsPaise },
    unpaidPaise: sum(db.bookings, (booking) => toUnpaidPaise(db, booking)),
    depositsHeldPaise: sum(db.deposits.filter((d) => d.state === "HELD"), (d) => d.amountPaise),
    partners,
  };
}
