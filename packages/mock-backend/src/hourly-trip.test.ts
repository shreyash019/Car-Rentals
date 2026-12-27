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
      searchAgain: { pickup: "airport", start: "2027-02-01T10:00", minutes: "240", km: "40" },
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
