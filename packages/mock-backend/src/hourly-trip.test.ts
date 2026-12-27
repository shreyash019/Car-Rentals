import { createServices } from "@car-rentals/core";
import { describe, expect, it } from "vitest";
import { errorCode } from "./gateway-contract";
import { START, setUp } from "./test-helpers";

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
    expect(await t.checkout()).toMatchObject({ status: "READY", mode: "HOURLY", total: "₹1,480", payBy: "11:40 am" });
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

describe("hourly trip", () => {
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

  it("goes from the payment to the end", async () => {
    const t = await paid();
    expect(await t.trip()).toMatchObject({ title: "Your booking is confirmed", driver: undefined, startCode: undefined, hasCar: false, isOpen: true, isLive: false });

    t.next();
    const ready = await t.trip();
    expect(ready).toMatchObject({ title: "Your driver is ready", next: undefined, mapLabel: "Pickup at City Airport" });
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
