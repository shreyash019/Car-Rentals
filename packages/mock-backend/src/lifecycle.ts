import type { Booking, HourlyBooking, Payment, SelfDriveBooking } from "@car-rentals/contracts";
import { isDriverFree, isListed, isVehicleFree } from "./availability";
import type { Database } from "./database";
import { fail } from "./errors";
import { owedPaise, toFinalBill } from "./hourly";
import { startChecks } from "./checks";
import { startReviews } from "./licence";
import { depositRefund } from "./pricing";
import { toExtraCharges } from "./self-drive";
import { moveBooking, moveDeposit, movePayment, nextBookingStates } from "./transitions";

const DAY_MS = 24 * 3_600_000;
const DRIVER_SEARCH_MS = 6000;
/** An hourly booking has a driver this long before the start, or it is cancelled. */
const DRIVER_DEADLINE_MS = 30 * 60_000;

// Changes to a booking together with its payment, deposit, car and driver.
// Every function edits the working copy of the database. It is saved only if the whole request succeeds.

export function nextId(db: Database, kind: string): string {
  db.sequence += 1;
  return `${kind}-${db.sequence}`;
}

export function findBooking(db: Database, id: string): Booking {
  return db.bookings.find((b) => b.id === id) ?? fail("NOT_FOUND", `No booking ${id}`);
}

function replace<T extends { id: string }>(items: T[], item: T): T {
  const index = items.findIndex((i) => i.id === item.id);
  if (index < 0) fail("NOT_FOUND", `No item ${item.id}`);
  items[index] = item;
  return item;
}

export const saveBooking = (db: Database, booking: Booking) => replace(db.bookings, booking);
export const savePayment = (db: Database, payment: Payment) => replace(db.payments, payment);

export const findPayment = (db: Database, booking: Booking) => db.payments.find((p) => p.id === booking.paymentId);
export const findDeposit = (db: Database, booking: Booking) => db.deposits.find((d) => d.bookingId === booking.id);

/** Four digits from the ID sequence. A real backend must use a random code. */
const startCode = (db: Database) => String(1000 + ((db.sequence * 7919) % 9000));

/** Picks a free driver and a car of the same partner. Returns undefined if there is none. */
function pickDriver(db: Database, booking: Exclude<Booking, { mode: "SELF_DRIVE" }>, exceptDriverId?: string) {
  const vehicles =
    booking.mode === "HOURLY"
      ? db.vehicles.filter((v) => v.id === booking.vehicleId)
      : db.vehicles.filter((v) => v.type === booking.vehicleType && isListed(db, v) && isVehicleFree(db, v.id, booking.range, booking.id));
  for (const driver of db.drivers) {
    const isFree =
      driver.id !== exceptDriverId && driver.state === "APPROVED" && driver.isOnline && isDriverFree(db.bookings, driver.id, booking.range, booking.id);
    const vehicle = isFree && vehicles.find((v) => v.partnerId === driver.partnerId);
    if (vehicle) return { driverId: driver.id, vehicleId: vehicle.id };
  }
  return undefined;
}

function assignDriver(db: Database, booking: Exclude<Booking, { mode: "SELF_DRIVE" }>, at: string, exceptDriverId?: string): Booking {
  // For a cab, the demo setting decides when the search ends (see catchUp).
  const isNobodyFree = booking.mode === "HOURLY" && db.settings.noDriverFound;
  const pick = isNobodyFree ? undefined : pickDriver(db, booking, exceptDriverId);
  if (!pick) {
    if (booking.mode === "CAB") return saveBooking(db, moveBooking(booking, "NO_DRIVER_FOUND", at));
    return cancelBooking(db, booking, at, "NO_DRIVER");
  }
  return saveBooking(db, moveBooking({ ...booking, ...pick, startCode: startCode(db) }, "DRIVER_ASSIGNED", at));
}

export function startDriverSearch(db: Database, bookingId: string, now: Date, exceptDriverId?: string) {
  db.driverSearches.push({ bookingId, endsAt: new Date(now.getTime() + DRIVER_SEARCH_MS).toISOString(), exceptDriverId });
}

/** The driver can't come. The trip goes back to searching, with the same price. */
export function cancelByDriver(db: Database, bookingId: string, now: Date): Booking {
  const booking = findBooking(db, bookingId);
  if (booking.mode !== "CAB" || !booking.driverId) return fail("INVALID_STATE", "This booking has no driver to cancel");
  const withoutDriver = { ...booking, driverId: undefined, vehicleId: undefined, startCode: undefined };
  const searching = saveBooking(db, moveBooking(withoutDriver, "SEARCHING_DRIVER", now.toISOString()));
  startDriverSearch(db, bookingId, now, booking.driverId);
  return searching;
}

/** Records a successful payment. A booking that was waiting for it becomes confirmed. */
export function settlePayment(db: Database, payment: Payment, at: string): Payment {
  const paid = savePayment(db, movePayment(payment, "SUCCEEDED", at));
  db.unclearPaymentIds = db.unclearPaymentIds.filter((id) => id !== payment.id);
  const booking = findBooking(db, payment.bookingId);
  if (booking.state === "PENDING_PAYMENT") saveBooking(db, moveBooking(booking, "CONFIRMED", at));
  const deposit = findDeposit(db, booking);
  if (deposit?.state === "NOT_PAID") replace(db.deposits, moveDeposit(deposit, "HELD", at));
  return paid;
}

/** What can be paid now, and the last attempt. A cab is paid after the trip, the other modes before it. */
export function findOpenPayment(db: Database, booking: Booking): { amountPaise: number; last?: Payment } | undefined {
  if (booking.mode === "HOURLY" && owedPaise(booking) > 0) {
    return { amountPaise: owedPaise(booking), last: db.payments.find((p) => p.id === booking.extraPaymentId) };
  }
  const isPayable = booking.state === (booking.mode === "CAB" ? "COMPLETED" : "PENDING_PAYMENT");
  return isPayable ? { amountPaise: booking.price.totalPaise, last: findPayment(db, booking) } : undefined;
}

export function createPayment(db: Database, booking: Booking, at: string): Payment {
  const { amountPaise } = findOpenPayment(db, booking) ?? fail("INVALID_STATE", "There is nothing to pay");
  const payment: Payment = {
    id: nextId(db, "payment"),
    bookingId: booking.id,
    state: "CREATED",
    amountPaise,
    refundedPaise: 0,
    createdAt: at,
    updatedAt: at,
  };
  db.payments.push(payment);
  const isExtra = booking.mode === "HOURLY" && booking.finalBill !== undefined;
  saveBooking(db, isExtra ? { ...booking, extraPaymentId: payment.id } : { ...booking, paymentId: payment.id });
  return savePayment(db, movePayment(payment, "PROCESSING", at));
}

/** Cancels and gives everything back. */
export function cancelBooking(
  db: Database,
  booking: Booking,
  at: string,
  cancelReason: NonNullable<HourlyBooking["cancelReason"]> = "REQUESTED",
): Booking {
  const payment = findPayment(db, booking);
  if (payment?.state === "PROCESSING") fail("INVALID_STATE", "A payment is still processing");
  const withReason = booking.mode === "HOURLY" ? { ...booking, cancelReason } : booking;
  const cancelled = saveBooking(db, moveBooking(withReason, "CANCELLED", at));
  if (payment?.state === "SUCCEEDED") {
    savePayment(db, { ...movePayment(payment, "REFUNDED", at), refundedPaise: payment.amountPaise });
  }
  returnWholeDeposit(db, booking, at);
  return cancelled;
}

/** The car never left the centre. */
function returnWholeDeposit(db: Database, booking: Booking, at: string) {
  const deposit = findDeposit(db, booking);
  if (deposit?.state !== "HELD") return;
  const pending = moveDeposit(deposit, "REFUND_PENDING", at);
  replace(db.deposits, { ...moveDeposit(pending, "REFUNDED", at), refundedPaise: deposit.amountPaise });
}

/** The customer never came. The rental is kept, and the whole deposit goes back. */
export function markNoShow(db: Database, bookingId: string, at: string): Booking {
  const booking = findBooking(db, bookingId);
  const missed = saveBooking(db, moveBooking(booking, "NO_SHOW", at));
  returnWholeDeposit(db, missed, at);
  const payment = findPayment(db, missed);
  const refundedPaise = findDeposit(db, missed)?.refundedPaise ?? 0;
  if (payment?.state === "SUCCEEDED") savePayment(db, { ...movePayment(payment, "PARTIALLY_REFUNDED", at), refundedPaise });
  return missed;
}

/** At the inspection: the charges are set, then the refund starts, or the whole deposit is used. */
function startDepositRefund(db: Database, booking: SelfDriveBooking, at: string) {
  const deposit = findDeposit(db, booking);
  if (deposit?.state !== "HELD") return;
  const extraCharges = toExtraCharges(booking, deposit, db.settings.carReturn);
  const extraChargesPaise = extraCharges.reduce((sum, c) => sum + c.amountPaise, 0);
  const refund = depositRefund(deposit.amountPaise, deposit.deductionPaise, extraChargesPaise);
  replace(db.deposits, { ...moveDeposit(deposit, refund > 0 ? "REFUND_PENDING" : "FORFEITED", at), extraCharges, extraChargesPaise });
}

function finishDepositRefund(db: Database, booking: Booking, at: string) {
  const deposit = findDeposit(db, booking);
  if (deposit?.state !== "REFUND_PENDING") return;
  const refundedPaise = depositRefund(deposit.amountPaise, deposit.deductionPaise, deposit.extraChargesPaise);
  replace(db.deposits, { ...moveDeposit(deposit, "REFUNDED", at), refundedPaise });
  const payment = findPayment(db, booking);
  if (payment?.state === "SUCCEEDED") savePayment(db, { ...movePayment(payment, "PARTIALLY_REFUNDED", at), refundedPaise });
}

/** Compares the real use with the estimate. Money that is too much goes back at once. */
function finishHourly(db: Database, booking: HourlyBooking, at: string): Booking {
  const payment = findPayment(db, booking) ?? fail("INVALID_STATE", "This booking was never paid");
  const finalBill = toFinalBill(booking, payment.amountPaise, db.settings.tripEnd);
  if (finalBill.differencePaise < 0) {
    savePayment(db, { ...movePayment(payment, "PARTIALLY_REFUNDED", at), refundedPaise: -finalBill.differencePaise });
  }
  return saveBooking(db, moveBooking({ ...booking, finalBill }, "COMPLETED", at));
}

/** Moves a booking one normal step forward, with everything that belongs to it. Used by the demo panel. */
export function advanceBooking(db: Database, bookingId: string, at: string): Booking {
  const booking = findBooking(db, bookingId);
  const isLate = booking.state === "PICKED_UP" && db.settings.carReturn === "LATE";
  const next = isLate ? "OVERDUE" : (nextBookingStates(booking)[0] ?? fail("INVALID_STATE", "This booking is already finished"));

  if (next === "CONFIRMED") {
    const open = findPayment(db, booking);
    settlePayment(db, open?.state === "PROCESSING" ? open : createPayment(db, booking, at), at);
    return findBooking(db, bookingId);
  }
  if (next === "DRIVER_ASSIGNED" && booking.mode !== "SELF_DRIVE") {
    const search = db.driverSearches.find((s) => s.bookingId === bookingId);
    db.driverSearches = db.driverSearches.filter((s) => s !== search);
    return assignDriver(db, booking, at, search?.exceptDriverId);
  }
  if (next === "COMPLETED" && booking.mode === "HOURLY") return finishHourly(db, booking, at);
  const moved = saveBooking(db, moveBooking(booking, next, at));
  if (moved.mode === "SELF_DRIVE" && next === "INSPECTED") startDepositRefund(db, moved, at);
  if (next === "COMPLETED") finishDepositRefund(db, moved, at);
  return moved;
}

/** Applies everything that should have happened by now: expired holds, drivers, searches, late or missed cars, checks. */
export function catchUp(db: Database, now: Date) {
  const at = now.toISOString();
  const passed = (utc: string) => Date.parse(utc) <= now.getTime();

  // Keep old quotes for a day, so a late booking gets "expired" instead of "not found".
  db.quotes = db.quotes.filter((q) => Date.parse(q.expiresAt) > now.getTime() - DAY_MS);

  if (db.settings.paymentResult !== "UNCLEAR") {
    for (const id of [...db.unclearPaymentIds]) {
      const payment = db.payments.find((p) => p.id === id);
      if (payment?.state === "PROCESSING") settlePayment(db, payment, at);
    }
  }

  startReviews(db, now);
  startChecks(db, now);

  for (const booking of [...db.bookings]) {
    if (booking.state === "PENDING_PAYMENT" && passed(booking.holdExpiresAt)) {
      // An unclear payment may still succeed, so keep the car until we know.
      if (findPayment(db, booking)?.state !== "PROCESSING") saveBooking(db, moveBooking(booking, "EXPIRED", at));
    } else if (booking.mode === "HOURLY" && booking.state === "CONFIRMED") {
      const startMs = Date.parse(booking.range.start);
      if (startMs <= now.getTime()) cancelBooking(db, booking, at, "NO_DRIVER");
      else if (startMs - DRIVER_DEADLINE_MS <= now.getTime()) assignDriver(db, booking, at);
    } else if (booking.mode === "SELF_DRIVE" && (booking.state === "CONFIRMED" || booking.state === "READY_FOR_PICKUP")) {
      if (passed(booking.range.end)) markNoShow(db, booking.id, at);
    } else if (booking.state === "PICKED_UP" && passed(booking.range.end)) {
      saveBooking(db, moveBooking(booking, "OVERDUE", at));
    }
  }

  const finished = db.driverSearches.filter((s) => passed(s.endsAt));
  db.driverSearches = db.driverSearches.filter((s) => !passed(s.endsAt));
  for (const { bookingId, exceptDriverId } of finished) {
    const booking = findBooking(db, bookingId);
    if (booking.mode !== "CAB" || booking.state !== "SEARCHING_DRIVER") continue;
    if (db.settings.noDriverFound) saveBooking(db, moveBooking(booking, "NO_DRIVER_FOUND", at));
    else assignDriver(db, booking, at, exceptDriverId);
  }
}
