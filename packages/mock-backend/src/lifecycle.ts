import type { Booking, Deposit, HourlyBooking, InspectCar, Payment, SelfDriveBooking } from "@car-rentals/contracts";
import { isDriverFree, isListed, isVehicleFree } from "./availability";
import type { Database } from "./database";
import { fail } from "./errors";
import { owedPaise, toFinalBill } from "./hourly";
import { startChecks } from "./checks";
import { startReviews } from "./licence";
import { isPlayable, movesOnAt, removePlayback } from "./playback";
import { depositRefund } from "./pricing";
import { sampleDamage, sampleHandover, sampleReturn, toExtraCharges } from "./self-drive";
import { moveBooking, moveDeposit, movePayment, nextBookingStates } from "./transitions";

const DAY_MS = 24 * 3_600_000;
const DRIVER_SEARCH_MS = 6000;
/** How long one driver can think about a request. */
const REQUEST_MS = 60_000;
/** The bank needs a moment for the deposit after an inspection. */
const DEPOSIT_REFUND_MS = 60_000;
/** An hourly booking gets its driver this long before the start. The driver can start the trip from then on. */
export const DRIVER_DEADLINE_MS = 30 * 60_000;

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

export type TripWithDriver = Exclude<Booking, { mode: "SELF_DRIVE" }>;

const ON_THE_ROAD: ReadonlySet<Booking["state"]> = new Set(["DRIVER_ASSIGNED", "DRIVER_ARRIVED", "IN_PROGRESS"]);

/** Drives now, even if the trip takes longer than planned. An hourly trip that hasn't started doesn't count. */
const isDriving = (db: Database, driverId: string) =>
  db.bookings.some((b) => b.mode !== "SELF_DRIVE" && b.driverId === driverId && (b.mode === "CAB" ? ON_THE_ROAD.has(b.state) : b.state === "IN_PROGRESS"));

const hasRefused = (db: Database, bookingId: string, driverId: string) => db.refusals.some((r) => r.bookingId === bookingId && r.driverId === driverId);

/** Picks a free driver and a car of the same partner. Returns undefined if there is none. */
export function pickDriver(db: Database, booking: TripWithDriver, onlyDriverId?: string) {
  const requests = db.driverSearches.flatMap((s) => (s.request && s.bookingId !== booking.id ? [s.request] : []));
  const vehicles =
    booking.mode === "HOURLY"
      ? db.vehicles.filter((v) => v.id === booking.vehicleId)
      : db.vehicles.filter(
          (v) =>
            v.type === booking.vehicleType &&
            isListed(db, v) &&
            isVehicleFree(db, v.id, booking.range, booking.id) &&
            !requests.some((r) => r.vehicleId === v.id),
        );
  for (const driver of db.drivers) {
    const isFree =
      (!onlyDriverId || driver.id === onlyDriverId) &&
      driver.state === "APPROVED" &&
      driver.isOnline &&
      !driver.blockedReason &&
      !hasRefused(db, booking.id, driver.id) &&
      !requests.some((r) => r.driverId === driver.id) &&
      !(booking.mode === "CAB" && isDriving(db, driver.id)) &&
      isDriverFree(db.bookings, driver.id, booking.range, booking.id);
    const vehicle = isFree && vehicles.find((v) => v.partnerId === driver.partnerId);
    if (vehicle) return { driverId: driver.id, vehicleId: vehicle.id };
  }
  return undefined;
}

function assignDriver(db: Database, booking: TripWithDriver, at: string): Booking {
  // For a cab, the demo setting decides when the search ends (see catchUp).
  const isNobodyFree = booking.mode === "HOURLY" && db.settings.noDriverFound;
  const pick = isNobodyFree ? undefined : pickDriver(db, booking);
  if (!pick) {
    if (booking.mode === "CAB") return saveBooking(db, moveBooking(booking, "NO_DRIVER_FOUND", at));
    return cancelBooking(db, booking, at, "NO_DRIVER");
  }
  return saveBooking(db, moveBooking({ ...booking, ...pick, startCode: startCode(db) }, "DRIVER_ASSIGNED", at));
}

const later = (now: Date, ms: number) => new Date(now.getTime() + ms).toISOString();
const endSearch = (db: Database, bookingId: string) => void (db.driverSearches = db.driverSearches.filter((s) => s.bookingId !== bookingId));

/** Asks one driver, who can answer until the time is up. */
export function sendRequest(db: Database, bookingId: string, request: { driverId: string; vehicleId: string }, now: Date) {
  db.driverSearches.push({ bookingId, endsAt: later(now, REQUEST_MS), request });
}

export function startDriverSearch(db: Database, bookingId: string, now: Date) {
  const booking = findBooking(db, bookingId);
  if (booking.mode !== "CAB" || db.settings.driversAnswer === "AUTO" || db.settings.noDriverFound) {
    db.driverSearches.push({ bookingId, endsAt: later(now, DRIVER_SEARCH_MS) });
    return;
  }
  const request = pickDriver(db, booking);
  if (request) sendRequest(db, bookingId, request, now);
  else saveBooking(db, moveBooking(booking, "NO_DRIVER_FOUND", now.toISOString()));
}

/** For the demo: open requests are no longer for one driver, because drivers answer by themselves again. */
export function releaseRequests(db: Database, now: Date) {
  const open = db.driverSearches.filter((s) => s.request);
  for (const { bookingId } of open) {
    endSearch(db, bookingId);
    startDriverSearch(db, bookingId, now);
  }
}

/** The open request for this driver, if there is one. */
export const findRequest = (db: Database, driverId: string) => db.driverSearches.find((s) => s.request?.driverId === driverId);

/** A no, or no answer in time. The next driver is asked. */
export function refuseRequest(db: Database, bookingId: string, driverId: string, now: Date) {
  db.refusals.push({ bookingId, driverId });
  endSearch(db, bookingId);
  startDriverSearch(db, bookingId, now);
}

/** The driver takes the trip. Fails when the car or the driver isn't free any more. */
export function acceptRequest(db: Database, bookingId: string, driverId: string, at: string): Booking {
  const booking = findBooking(db, bookingId);
  if (booking.mode !== "CAB") return fail("INVALID_STATE", "Only cab trips have requests");
  const pick = pickDriver(db, booking, driverId) ?? fail("REQUEST_CLOSED", "The car or the driver isn't free any more");
  endSearch(db, bookingId);
  return saveBooking(db, moveBooking({ ...booking, ...pick, startCode: startCode(db) }, "DRIVER_ASSIGNED", at));
}

/** An hourly booking keeps its car, so only another driver of the same partner can take over. Without one it is cancelled. */
function replaceHourlyDriver(db: Database, booking: HourlyBooking, at: string): Booking {
  if (booking.state !== "DRIVER_ASSIGNED") return fail("INVALID_STATE", "The trip has started or is over");
  const next = db.settings.noDriverFound ? undefined : pickDriver(db, booking);
  if (!next) return cancelBooking(db, booking, at, "NO_DRIVER");
  // The old driver may know the old code.
  db.sequence += 1;
  return saveBooking(db, { ...booking, ...next, startCode: startCode(db) });
}

/** The driver can't come. A cab trip goes back to searching, with the same price. */
export function cancelByDriver(db: Database, bookingId: string, now: Date) {
  const booking = findBooking(db, bookingId);
  if (booking.mode === "SELF_DRIVE" || !booking.driverId) return fail("INVALID_STATE", "This booking has no driver to cancel");
  db.refusals.push({ bookingId, driverId: booking.driverId });
  if (booking.mode === "HOURLY") return void replaceHourlyDriver(db, booking, now.toISOString());
  const withoutDriver = { ...booking, driverId: undefined, vehicleId: undefined, startCode: undefined };
  saveBooking(db, moveBooking(withoutDriver, "SEARCHING_DRIVER", now.toISOString()));
  startDriverSearch(db, bookingId, now);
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

/** A driver stops getting requests, and says no to an open one. Trips stay. */
export function setOffline(db: Database, driverId: string, now: Date) {
  const driver = db.drivers.find((d) => d.id === driverId);
  if (driver) driver.isOnline = false;
  const open = findRequest(db, driverId);
  if (open) refuseRequest(db, open.bookingId, driverId, now);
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
  endSearch(db, booking.id);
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

/** The deposit after an inspection: the charges are set, then the refund starts, or the whole deposit is used. Nothing is saved. */
export function chargeDeposit(db: Database, booking: SelfDriveBooking, damage: InspectCar["damage"], at: string): Deposit {
  const deposit = findDeposit(db, booking) ?? fail("INTERNAL_ERROR", "A rental without a deposit");
  const extraCharges = toExtraCharges(booking, deposit, damage);
  const extraChargesPaise = extraCharges.reduce((sum, c) => sum + c.amountPaise, 0);
  const refund = depositRefund(deposit.amountPaise, deposit.deductionPaise, extraChargesPaise);
  return { ...moveDeposit(deposit, refund > 0 ? "REFUND_PENDING" : "FORFEITED", at), extraCharges, extraChargesPaise };
}

/** The car was checked. The refund ends a little later, see catchUp. */
export function inspectCar(db: Database, booking: SelfDriveBooking, damage: InspectCar["damage"], at: string): Booking {
  const inspected = saveBooking(db, moveBooking(booking, "INSPECTED", at));
  replace(db.deposits, chargeDeposit(db, booking, damage, at));
  return inspected;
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
export function finishHourly(db: Database, booking: HourlyBooking, at: string, reportedKm?: number): Booking {
  const payment = findPayment(db, booking) ?? fail("INVALID_STATE", "This booking was never paid");
  const finalBill = toFinalBill(booking, payment.amountPaise, db.settings.tripEnd, reportedKm);
  if (finalBill.differencePaise < 0) {
    savePayment(db, { ...movePayment(payment, "PARTIALLY_REFUNDED", at), refundedPaise: -finalBill.differencePaise });
  }
  return saveBooking(db, moveBooking({ ...booking, finalBill }, "COMPLETED", at));
}

/** A finished cab trip can go back only while nothing was paid, and the driver and the car are still free. */
export function canRestart(db: Database, booking: Booking): boolean {
  if (booking.mode !== "CAB" || booking.paymentId || !(isPlayable(booking) || booking.state === "COMPLETED")) return false;
  return !db.bookings.some(
    (b) => b.id !== booking.id && b.mode === "CAB" && ON_THE_ROAD.has(b.state) && (b.driverId === booking.driverId || b.vehicleId === booking.vehicleId),
  );
}

/** Only for the demo: the trip begins again, with the same driver on the way to the customer. A real trip never goes back. */
export function restartTrip(db: Database, bookingId: string, at: string): Booking {
  const booking = findBooking(db, bookingId);
  if (booking.mode !== "CAB" || !canRestart(db, booking)) return fail("INVALID_STATE", "This trip can't start again");
  removePlayback(db, bookingId);
  const assigned = booking.timeline.map((entry) => entry.state).lastIndexOf("DRIVER_ASSIGNED");
  const timeline = [...booking.timeline.slice(0, assigned), { state: "DRIVER_ASSIGNED" as const, at }];
  return saveBooking(db, { ...booking, state: "DRIVER_ASSIGNED", timeline });
}

/** Moves the trips that the demo plays by itself. */
function playTrips(db: Database, now: Date) {
  for (const playback of [...db.tripPlaybacks]) {
    let booking = findBooking(db, playback.bookingId);
    for (let next = movesOnAt(booking, playback); next && next <= now; next = movesOnAt(booking, playback)) {
      booking = advanceBooking(db, booking.id, next.toISOString());
      Object.assign(playback, { since: next.toISOString(), elapsedMs: 0 });
    }
    if (!isPlayable(booking)) removePlayback(db, booking.id);
  }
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
    endSearch(db, bookingId);
    return assignDriver(db, booking, at);
  }
  if (next === "COMPLETED" && booking.mode === "HOURLY") return finishHourly(db, booking, at);
  if (booking.mode === "SELF_DRIVE") return advanceRental(db, booking, next, at);
  return saveBooking(db, moveBooking(booking, next, at));
}

/** Does what centre staff would do, with sample values. */
function advanceRental(db: Database, booking: SelfDriveBooking, next: Booking["state"], at: string): Booking {
  const { carReturn } = db.settings;
  if (next === "INSPECTED") return inspectCar(db, booking, sampleDamage(carReturn), at);
  if (next === "COMPLETED") return finishRental(db, booking, at);
  const handover = booking.handover ?? sampleHandover(at);
  const records = next === "PICKED_UP" ? { handover } : next === "RETURNED" ? { returned: sampleReturn(handover, carReturn, at) } : {};
  return saveBooking(db, moveBooking({ ...booking, ...records }, next, at));
}

/** The rest of the deposit has arrived. */
function finishRental(db: Database, booking: SelfDriveBooking, at: string): Booking {
  const finished = saveBooking(db, moveBooking(booking, "COMPLETED", at));
  finishDepositRefund(db, finished, at);
  return finished;
}

/** Applies everything that should have happened by now: expired holds, drivers, searches, late or missed cars, refunds, checks. */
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
    } else if (booking.mode === "SELF_DRIVE" && booking.state === "INSPECTED") {
      const inspectedAt = Date.parse(booking.timeline.at(-1)?.at ?? at);
      if (inspectedAt + DEPOSIT_REFUND_MS <= now.getTime()) finishRental(db, booking, at);
    }
  }

  playTrips(db, now);

  const finished = db.driverSearches.filter((s) => passed(s.endsAt));
  db.driverSearches = db.driverSearches.filter((s) => !passed(s.endsAt));
  for (const { bookingId, request } of finished) {
    const booking = findBooking(db, bookingId);
    if (booking.mode !== "CAB" || booking.state !== "SEARCHING_DRIVER") continue;
    if (request) refuseRequest(db, bookingId, request.driverId, now);
    else if (db.settings.noDriverFound) saveBooking(db, moveBooking(booking, "NO_DRIVER_FOUND", at));
    else assignDriver(db, booking, at);
  }
}
