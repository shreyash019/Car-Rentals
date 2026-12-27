import { createServices } from "@car-rentals/core";
import { describe, expect, it } from "vitest";
import { errorCode } from "./gateway-contract";
import { START, setUp } from "./test-helpers";
import type { DemoSettings } from "./database";

// Booking a car with a driver through the services, on the mock backend. START is 10 January 2027, 11:30 am in the city.

const SEARCH = { pickup: "airport", start: "2027-02-01T10:00", minutes: 240, km: 40 };
const MINUTE_MS = 60_000;

async function start() {
  const t = setUp();
  const services = createServices(t.gateways, () => START);
  const result = await services.search.findHourlyOffers(SEARCH);
  const quoteId = result?.offers.find((o) => o.id === "SEDAN")?.quoteId ?? "";
  return { ...t, ...services, result, quoteId };
}

async function book() {
  const t = await start();
  const { bookingId } = await t.hourly.book(t.quoteId);
  return { ...t, bookingId, checkout: () => t.payments.getCheckout(bookingId) };
}

describe("hourly booking", () => {
  it("keeps a car, takes the estimate and confirms", async () => {
    const t = await book();
    expect(t.result?.validUntil).toBe("11:40 am");
    expect(await t.checkout()).toMatchObject({ status: "READY", stage: "BEFORE_TRIP", total: "₹1,480", payBy: "11:40 am" });
    await t.payments.pay(t.bookingId);
    expect(await t.checkout()).toMatchObject({ status: "PAID", payBy: undefined });
    expect((await t.bookings.get(t.bookingId)).state.label).toBe("Confirmed");
  });

  it("books one price once, however often it is chosen", async () => {
    const t = await book();
    expect(await t.hourly.book(t.quoteId)).toEqual({ bookingId: t.bookingId });
  });

  it("refuses a price that is too old", async () => {
    const t = await start();
    t.passTime(10 * MINUTE_MS);
    expect(await errorCode(t.hourly.book(t.quoteId))).toBe("QUOTE_EXPIRED");
  });

  it("offers the same search again when nobody paid in time", async () => {
    const t = await book();
    t.passTime(10 * MINUTE_MS);
    expect(await t.checkout()).toMatchObject({
      status: "EXPIRED",
      payBy: undefined,
      searchAgain: { mode: "HOURLY", form: { pickup: "airport", start: "2027-02-01T10:00", minutes: "240", km: "40" } },
    });
  });

  it("keeps the car after a failed payment, until the time is over", async () => {
    const t = await book();
    t.demo.changeSettings({ paymentResult: "FAILURE" });
    await t.payments.pay(t.bookingId);
    expect(await t.checkout()).toMatchObject({ status: "FAILED", payBy: "11:40 am" });
    t.passTime(10 * MINUTE_MS);
    expect((await t.checkout()).status).toBe("EXPIRED");
  });

  it("never lets a booking expire while its payment is unclear", async () => {
    const t = await book();
    t.demo.changeSettings({ paymentResult: "UNCLEAR" });
    await t.payments.pay(t.bookingId);
    t.passTime(60 * MINUTE_MS);
    expect(await t.checkout()).toMatchObject({ status: "PROCESSING", payBy: undefined });
    t.demo.changeSettings({ paymentResult: "SUCCESS" });
    expect((await t.checkout()).status).toBe("PAID");
  });

  it("takes no money when the car is taken during checkout", async () => {
    const t = await book();
    t.demo.changeSettings({ carTakenDuringCheckout: true });
    expect(await errorCode(t.payments.pay(t.bookingId))).toBe("VEHICLE_UNAVAILABLE");
    expect((await t.checkout()).status).toBe("EXPIRED");
    expect((await t.bookings.get(t.bookingId)).payment).toBeUndefined();
  });
});

const HOUR_MS = 60 * MINUTE_MS;
/** From START to the start of the trip. */
const UNTIL_START_MS = Date.parse("2027-02-01T04:30:00.000Z") - START.getTime();

async function paid() {
  const t = await book();
  await t.payments.pay(t.bookingId);
  const trip = async () => {
    const view = await t.trips.get(t.bookingId);
    if (!view) throw new Error("Not a trip with a driver");
    return view;
  };
  return { ...t, trip, next: () => t.demo.advanceBooking(t.bookingId) };
}

describe("hourly trip", () => {
  it("goes from the payment to the end", async () => {
    const t = await paid();
    expect(await t.trip()).toMatchObject({ title: "Your booking is confirmed", driver: undefined, startCode: undefined, hasCar: false, isOpen: true, isLive: false });

    t.next();
    const ready = await t.trip();
    expect(ready).toMatchObject({ title: "Your driver is ready", next: undefined, mapLabel: "Pickup at Delhi Airport, Terminal 3" });
    expect(ready.message).toContain("1 Feb 2027, 10:00 am");
    expect(ready.startCode).toMatch(/^\d{4}$/);
    expect(ready.driver?.plate).toBeTruthy();

    t.next();
    expect(await t.trip()).toMatchObject({ title: "You're on your way", startCode: undefined, cancelNote: undefined, isLive: true });
    t.next();
    expect(await t.trip()).toMatchObject({ title: "Your trip is finished", next: "RECEIPT", isOpen: false, hasCar: false });
    expect((await t.bookings.get(t.bookingId)).canRate).toBe(true);
  });

  it("shows the car from one hour before the start, then while it drives", async () => {
    const t = await paid();
    expect(await t.trips.getCar(t.bookingId)).toBeNull();
    t.next();
    t.passTime(UNTIL_START_MS - HOUR_MS - 1000);
    expect(await t.trips.getCar(t.bookingId)).toBeNull();
    t.passTime(1000);
    expect((await t.trips.getCar(t.bookingId))?.eta).toBe("Arrives in about 6 min");
    t.passTime(HOUR_MS);
    const [pickup] = (await t.trip()).markers;
    const waiting = await t.trips.getCar(t.bookingId);
    expect(waiting?.marker).toMatchObject({ lat: pickup?.lat, lng: pickup?.lng });
    expect(waiting?.eta).toBeUndefined();

    t.next();
    const first = await t.trips.getCar(t.bookingId);
    t.passTime(20_000);
    const second = await t.trips.getCar(t.bookingId);
    expect(second?.marker).not.toEqual(first?.marker);
    expect(second?.route).toEqual(first?.route);
    // Long trips go round and round, and never leave the route.
    t.passTime(3 * HOUR_MS);
    expect(await t.trips.getCar(t.bookingId)).toMatchObject({ marker: { lat: expect.any(Number) }, eta: undefined });
  });

  it.each([0, 1])("gives everything back when it is cancelled before the start (%i steps later)", async (steps) => {
    const t = await paid();
    for (let i = 0; i < steps; i++) t.next();
    expect((await t.trip()).cancelNote).toBe("You get ₹1,480 back.");
    const cancelled = await t.bookings.cancel(t.bookingId);
    expect(cancelled).toMatchObject({ message: "You get ₹1,480 back.", cancelNote: undefined, canFollow: false, payment: { refunded: 1480, state: { label: "Refunded" } } });
    expect(await t.trip()).toMatchObject({ title: "This booking was cancelled", next: "SEARCH_AGAIN" });
  });

  it("frees the car when an unpaid booking is cancelled", async () => {
    const t = await book();
    const freeSedans = async () => (await t.gateways.fleet.searchVehicles({ type: "SEDAN", range: { start: "2027-02-01T04:30:00.000Z", end: "2027-02-01T08:30:00.000Z" } })).length;
    const before = await freeSedans();
    expect((await t.trips.get(t.bookingId))?.cancelNote).toBe("You haven't paid anything yet.");
    await t.bookings.cancel(t.bookingId);
    expect(await freeSedans()).toBe(before + 1);
  });

  it("can't be cancelled while the payment is unclear, or after the start", async () => {
    const unclear = await book();
    unclear.demo.changeSettings({ paymentResult: "UNCLEAR" });
    await unclear.payments.pay(unclear.bookingId);
    expect(await unclear.trips.get(unclear.bookingId)).toMatchObject({ title: "We're waiting for your payment", cancelNote: undefined, next: undefined });
    expect(await errorCode(unclear.bookings.cancel(unclear.bookingId))).toBe("INVALID_STATE");

    const t = await paid();
    t.next();
    t.next();
    expect(await errorCode(t.bookings.cancel(t.bookingId))).toBe("INVALID_STATE");
  });

  it("puts an unpaid booking first in the menu, then the trip with a driver", async () => {
    const t = await book();
    expect(await t.trips.getCurrent()).toEqual({ bookingId: t.bookingId, needsPayment: true });
    await t.payments.pay(t.bookingId);
    // Confirmed only: a sample cab trip of the same customer is still going on.
    expect((await t.trips.getCurrent())?.bookingId).toBe("booking-3");
    t.demo.advanceBooking(t.bookingId);
    expect(await t.trips.getCurrent()).toEqual({ bookingId: t.bookingId, needsPayment: false });
  });
});

describe("no driver", () => {
  const DEADLINE_MS = UNTIL_START_MS - 30 * MINUTE_MS;

  it("assigns a driver 30 minutes before the start", async () => {
    const t = await paid();
    t.passTime(DEADLINE_MS - 1000);
    expect((await t.trip()).state.label).toBe("Confirmed");
    t.passTime(1000);
    expect((await t.trip()).title).toBe("Your driver is ready");
  });

  it("cancels and gives everything back when nobody is free by then", async () => {
    const t = await paid();
    t.demo.changeSettings({ noDriverFound: true });
    t.passTime(DEADLINE_MS);
    expect(await t.trip()).toMatchObject({
      title: "We couldn't find a driver",
      message: "Sorry, no driver was free for this trip. We cancelled the booking, and you get ₹1,480 back.",
      next: "SEARCH_AGAIN",
      cancelNote: undefined,
    });
    expect((await t.bookings.get(t.bookingId)).payment).toMatchObject({ refunded: 1480, state: { label: "Refunded" } });
  });

  it("does the same from the demo panel, and never says it when the customer cancels", async () => {
    const t = await paid();
    t.demo.changeSettings({ noDriverFound: true });
    t.next();
    expect((await t.trip()).title).toBe("We couldn't find a driver");
    const other = await paid();
    await other.bookings.cancel(other.bookingId);
    expect((await other.trip()).title).toBe("This booking was cancelled");
  });

  it("frees the car again", async () => {
    const t = await paid();
    const range = { start: "2027-02-01T04:30:00.000Z", end: "2027-02-01T08:30:00.000Z" };
    const freeSedans = async () => (await t.gateways.fleet.searchVehicles({ type: "SEDAN", range })).length;
    const before = await freeSedans();
    t.demo.changeSettings({ noDriverFound: true });
    t.next();
    expect(await freeSedans()).toBe(before + 1);
  });
});

describe("extend", () => {
  const option = async (t: Awaited<ReturnType<typeof paid>>, label: string) => {
    const found = (await t.trip()).extendOptions.find((o) => o.label === label);
    if (!found) throw new Error(`No option ${label}`);
    return found.id;
  };

  it("shows the price first, then keeps the car longer without taking money", async () => {
    const t = await paid();
    const end = await option(t, "2 hours");
    expect(await t.hourly.previewExtension(t.bookingId, end)).toMatchObject({ end: "1 Feb 2027, 4:00 pm", extra: "₹500", price: { total: 1980 } });
    expect((await t.bookings.get(t.bookingId)).when).toContain("2:00 pm");

    expect(await t.hourly.extend(t.bookingId, end)).toEqual({ end: "1 Feb 2027, 4:00 pm" });
    expect(await t.hourly.extend(t.bookingId, end)).toEqual({ end: "1 Feb 2027, 4:00 pm" });
    expect(await t.bookings.get(t.bookingId)).toMatchObject({
      total: 1980,
      priceNote: "This is an estimate. You paid ₹1,480. After the trip you pay the difference or get it back.",
      payment: { amount: 1480 },
      checkout: "PAID",
      cancelNote: "You get ₹1,480 back.",
    });
  });

  it("works until the trip ends, and not before the payment", async () => {
    const unpaid = await book();
    expect((await unpaid.trips.get(unpaid.bookingId))?.extendOptions).toEqual([]);
    const t = await paid();
    t.next();
    await t.hourly.extend(t.bookingId, await option(t, "30 minutes"));
    t.next();
    const end = await option(t, "1 hour");
    await t.hourly.extend(t.bookingId, end);
    expect((await t.bookings.get(t.bookingId)).when).toContain("3:30 pm");
    const later = await option(t, "1 hour");
    t.next();
    expect((await t.trip()).extendOptions).toEqual([]);
    expect(await errorCode(t.hourly.extend(t.bookingId, later))).toBe("INVALID_STATE");
  });

  it("keeps the agreed rates when the rates change", async () => {
    const t = await paid();
    const end = await option(t, "2 hours");
    t.editData((db) => void (db.rates.hourly.SEDAN.perHourPaise = 999_00));
    expect((await t.hourly.previewExtension(t.bookingId, end)).extra).toBe("₹500");
  });

  it("isn't possible when the car has another booking right after", async () => {
    const t = await paid();
    const [quote] = (await t.gateways.hourly.getQuotes({
      pickup: { label: "Pickup", lat: 28.64, lng: 77.22 },
      range: { start: "2027-02-01T10:30:00.000Z", end: "2027-02-01T12:30:00.000Z" },
      expectedKm: 10,
    })).filter((q) => q.vehicleType === "SEDAN");
    const next = await t.gateways.hourly.createBooking({ quoteId: quote?.id ?? "" }, "next");
    const { booking } = await t.gateways.bookings.getBooking(t.bookingId);
    expect(next.vehicleId).toBe(booking.mode === "HOURLY" && booking.vehicleId);

    // The next booking starts at 4:00 pm, and a car needs one hour between two bookings.
    expect(await errorCode(t.hourly.previewExtension(t.bookingId, await option(t, "1.5 hours")))).toBe("EXTENSION_UNAVAILABLE");
    expect(await errorCode(t.hourly.extend(t.bookingId, await option(t, "1.5 hours")))).toBe("EXTENSION_UNAVAILABLE");
    await t.hourly.extend(t.bookingId, await option(t, "1 hour"));
    expect((await t.bookings.get(t.bookingId)).when).toContain("3:00 pm");
  });

  it("goes up to 30 days in total, in steps of 30 minutes", async () => {
    const t = await paid();
    expect((await t.trip()).extendOptions.at(-1)?.label).toBe("29 days");
    for (const end of ["2027-02-01T08:45:00.000Z", "2027-02-01T08:00:00.000Z", "2027-03-03T05:00:00.000Z"]) {
      expect(await errorCode(t.hourly.previewExtension(t.bookingId, end)), end).toBe("VALIDATION_FAILED");
    }
  });

  it("is only for the customer's own hourly bookings", async () => {
    const t = await paid();
    const end = await option(t, "1 hour");
    expect(await errorCode(t.hourly.extend("booking-3", end))).toBe("INVALID_STATE");
    t.demo.changeSettings({ userId: "user-2" });
    expect(await errorCode(t.hourly.extend(t.bookingId, end))).toBe("NOT_FOUND");
    t.demo.changeSettings({ userId: "user-6" });
    expect(await errorCode(t.hourly.extend(t.bookingId, end))).toBe("FORBIDDEN");
  });
});

describe("final bill", () => {
  async function finished(tripEnd: DemoSettings["tripEnd"]) {
    const t = await paid();
    t.demo.changeSettings({ tripEnd });
    for (let i = 0; i < 3; i++) t.next();
    return { ...t, checkout: () => t.payments.getCheckout(t.bookingId), details: () => t.bookings.get(t.bookingId) };
  }
  const fact = (facts: { label: string; value: string }[], label: string) => facts.find((f) => f.label === label)?.value;

  it("changes nothing when the trip went as booked", async () => {
    const t = await finished("ON_TIME");
    const details = await t.details();
    expect(details).toMatchObject({ total: 1480, checkout: "PAID", priceNote: undefined, payment: { label: "Payment", refunded: 0 }, extraPayment: undefined });
    expect(fact(details.facts, "Time used")).toBe("4 h");
    expect(await errorCode(t.gateways.payments.pay(t.bookingId, "again"))).toBe("INVALID_STATE");
  });

  it("gives money back when the trip was shorter", async () => {
    const t = await finished("EARLY");
    expect(await t.trip()).toMatchObject({ message: "You used less than you paid for, so you get ₹245 back.", next: "RECEIPT" });
    const details = await t.details();
    expect(details).toMatchObject({
      total: 1235,
      checkout: "PAID",
      priceNote: "You paid ₹1,480 before the trip, so you get ₹245 back.",
      payment: { refunded: 245, state: { label: "Partly refunded" } },
    });
    expect(fact(details.facts, "Time used")).toBe("3 h 10 min, charged as 3.5 hours");
    expect(fact(details.facts, "Distance driven")).toBe("30 km");
  });

  it("asks for the difference when the trip was longer", async () => {
    const t = await finished("LATE");
    expect(await t.trip()).toMatchObject({ message: "₹370 is still open. Pay it to get the receipt.", next: "PAY", toPay: "₹370" });
    expect(await t.checkout()).toMatchObject({ status: "READY", stage: "DIFFERENCE", total: "₹370", totalLabel: "Still to pay", payBy: undefined, priceNote: undefined });
    expect((await t.checkout()).price).toMatchObject({ total: 370, lines: [{ amount: 600 }, { amount: 1250 }, { amount: 0 }, { id: "PAID", amount: -1480 }] });
    expect(await t.details()).toMatchObject({ total: 1850, checkout: "READY", toPay: "₹370", payment: { label: "Payment before the trip" }, priceNote: "You paid ₹1,480 before the trip, so ₹370 is still open." });
    expect(await t.trips.getCurrent()).toEqual({ bookingId: t.bookingId, needsPayment: true });

    await t.payments.pay(t.bookingId);
    await t.payments.pay(t.bookingId);
    expect(await t.checkout()).toMatchObject({ status: "PAID", total: "₹370" });
    expect(await t.trip()).toMatchObject({ message: "Thank you for travelling with us.", next: "RECEIPT" });
    expect(await t.details()).toMatchObject({
      priceNote: "You paid ₹1,480 before the trip and ₹370 after it.",
      payment: { amount: 1480, refunded: 0 },
      extraPayment: { amount: 370, state: { label: "Paid" } },
    });
    expect((await t.trips.getCurrent())?.bookingId).not.toBe(t.bookingId);
  });

  it("keeps the first payment when the second one fails or stays unclear", async () => {
    const t = await finished("LATE");
    t.demo.changeSettings({ paymentResult: "FAILURE" });
    await t.payments.pay(t.bookingId);
    expect(await t.checkout()).toMatchObject({ status: "FAILED", total: "₹370", payBy: undefined });
    t.demo.changeSettings({ paymentResult: "UNCLEAR" });
    await t.payments.pay(t.bookingId);
    expect((await t.checkout()).status).toBe("PROCESSING");
    expect(await t.trip()).toMatchObject({ next: "SEE_PAYMENT", message: expect.stringContaining("Please don't pay again") });
    t.demo.changeSettings({ paymentResult: "SUCCESS" });
    expect((await t.checkout()).status).toBe("PAID");
    expect((await t.details()).payment).toMatchObject({ amount: 1480, state: { label: "Paid" } });
  });

  it("counts an extension that wasn't paid yet", async () => {
    const t = await paid();
    const end = (await t.trip()).extendOptions.find((o) => o.label === "2 hours")?.id ?? "";
    await t.hourly.extend(t.bookingId, end);
    for (let i = 0; i < 3; i++) t.next();
    expect(await t.trip()).toMatchObject({ next: "PAY", toPay: "₹500" });
  });
});
