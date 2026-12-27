import { createServices } from "@car-rentals/core";
import { describe, expect, it } from "vitest";
import { errorCode } from "./gateway-contract";
import { START, setUp } from "./test-helpers";

// The whole cab trip through the services, on the mock backend.

const SEARCH_MS = 7000;

async function start() {
  const t = setUp();
  const services = createServices(t.gateways, () => START);
  const offers = await services.search.findCabOffers({ pickup: "station", drop: "market" });
  const quoteId = offers?.offers.find((o) => o.id === "SEDAN")?.quoteId ?? "";
  const quote = await services.cab.getQuote(quoteId);
  const { bookingId } = await services.cab.book(quoteId);
  const trip = async () => {
    const view = await services.trips.get(bookingId);
    if (!view) throw new Error("Not a cab trip");
    return view;
  };
  return { ...t, ...services, quoteId, quote, bookingId, trip, next: () => t.demo.advanceBooking(bookingId) };
}

describe("cab trip", () => {
  it("goes from the fare to the rating", async () => {
    const t = await start();
    expect(t.quote).toMatchObject({ title: "Sedan", validUntil: "11:40 am", price: { total: 151 } });
    expect(t.quote.facts[0]).toEqual({ label: "From", value: "New Delhi Railway Station" });
    expect(await t.trip()).toMatchObject({ title: "Finding a driver", isSearching: true, cancelNote: "You haven't paid anything yet.", driver: undefined, startCode: undefined });
    expect(await t.trips.getCurrent()).toEqual({ bookingId: t.bookingId, needsPayment: false });
    expect((await t.payments.getCheckout(t.bookingId)).status).toBe("NOT_YET");

    t.passTime(SEARCH_MS);
    const coming = await t.trip();
    expect(coming).toMatchObject({ title: "Your driver is on the way", hasCar: true, toPay: "₹151", searchAgain: { mode: "CAB", form: { pickup: "station", drop: "market" } } });
    expect(coming.startCode).toMatch(/^\d{4}$/);
    expect(coming.driver?.plate).toBeTruthy();

    t.next();
    expect((await t.trip()).title).toBe("Your driver is here");
    t.next();
    expect(await t.trip()).toMatchObject({ title: "You're on your way", cancelNote: undefined, startCode: undefined });
    t.next();
    expect(await t.trip()).toMatchObject({ title: "You've arrived", next: "PAY", isOpen: false });
    expect(await t.trips.getCurrent()).toEqual({ bookingId: t.bookingId, needsPayment: true });

    await t.payments.pay(t.bookingId);
    expect(await t.payments.getCheckout(t.bookingId)).toMatchObject({ status: "PAID", total: "₹151" });
    expect((await t.trip()).next).toBe("RECEIPT");

    expect((await t.bookings.get(t.bookingId)).canRate).toBe(true);
    expect(await t.bookings.rate(t.bookingId, { stars: 4, comment: "" })).toMatchObject({ canRate: false, rating: { stars: 4, comment: undefined } });
  });

  it("moves the car to the pickup, waits, then drives to the drop", async () => {
    const t = await start();
    expect(await t.trips.getCar(t.bookingId)).toBeNull();
    t.passTime(SEARCH_MS);
    await t.trip();
    const first = await t.trips.getCar(t.bookingId);
    expect(first?.eta).toBe("Arrives in about 6 min");
    t.passTime(20_000);
    const second = await t.trips.getCar(t.bookingId);
    expect(second?.marker).not.toEqual(first?.marker);
    expect(second?.route).toEqual(first?.route);
    t.passTime(60_000);
    const pickup = (await t.trip()).markers[0];
    expect(await t.trips.getCar(t.bookingId)).toMatchObject({ marker: { lat: pickup?.lat, lng: pickup?.lng }, eta: "Arrives in about 1 min" });
    t.next();
    expect((await t.trips.getCar(t.bookingId))?.eta).toBeUndefined();
    t.next();
    t.passTime(60_000);
    const drop = (await t.trip()).markers[1];
    expect((await t.trips.getCar(t.bookingId))?.marker).toMatchObject({ lat: drop?.lat, lng: drop?.lng });
  });

  it("finds someone else when the driver cancels, for the same fare", async () => {
    const t = await start();
    t.passTime(SEARCH_MS);
    const before = await t.trip();
    t.demo.cancelByDriver(t.bookingId);
    expect(await t.trip()).toMatchObject({ title: "Finding another driver", driver: undefined, startCode: undefined, toPay: before.toPay });
    t.passTime(SEARCH_MS);
    const after = await t.trip();
    expect(after.title).toBe("Your driver is on the way");
    expect(after.driver?.name).not.toBe(before.driver?.name);
    t.next();
    t.next();
    expect(() => t.demo.cancelByDriver(t.bookingId)).toThrow();
  });

  it("books one price once, however often it is confirmed", async () => {
    const t = await start();
    expect((await t.cab.book(t.quoteId)).bookingId).toBe(t.bookingId);
  });

  it("refuses a price that is too old", async () => {
    const t = await start();
    const again = await t.search.findCabOffers({ pickup: "station", drop: "market" });
    const quoteId = again?.offers[0]?.quoteId ?? "";
    t.passTime(11 * 60_000);
    expect(await errorCode(t.cab.getQuote(quoteId))).toBe("QUOTE_EXPIRED");
    expect(await errorCode(t.cab.book(quoteId))).toBe("QUOTE_EXPIRED");
  });

  it("can be cancelled until it starts", async () => {
    const t = await start();
    t.passTime(SEARCH_MS);
    await t.trip();
    await t.bookings.cancel(t.bookingId);
    expect(await t.trip()).toMatchObject({ title: "This trip was cancelled", next: "SEARCH_AGAIN", hasCar: false });
    expect((await t.payments.getCheckout(t.bookingId)).status).toBe("CLOSED");
    // A sample trip of the same customer is still going on.
    expect((await t.trips.getCurrent())?.bookingId).toBe("booking-3");
  });
});

describe("payment after a trip", () => {
  async function finished() {
    const t = await start();
    t.passTime(SEARCH_MS);
    await t.trip();
    for (let i = 0; i < 3; i++) t.next();
    const attempts = () => t.gateways.bookings.getBooking(t.bookingId).then(({ payment }) => payment?.id);
    return { ...t, attempts, status: async () => (await t.payments.getCheckout(t.bookingId)).status };
  }

  it("can be tried again after it fails", async () => {
    const t = await finished();
    t.demo.changeSettings({ paymentResult: "FAILURE" });
    await t.payments.pay(t.bookingId);
    expect(await t.status()).toBe("FAILED");
    const first = await t.attempts();
    t.demo.changeSettings({ paymentResult: "SUCCESS" });
    await t.payments.pay(t.bookingId);
    expect(await t.status()).toBe("PAID");
    expect(await t.attempts()).not.toBe(first);
  });

  it("never starts a second payment while the first is unclear, or after it succeeded", async () => {
    const t = await finished();
    t.demo.changeSettings({ paymentResult: "UNCLEAR" });
    await t.payments.pay(t.bookingId);
    const first = await t.attempts();
    await t.payments.pay(t.bookingId);
    expect(await t.status()).toBe("PROCESSING");
    t.demo.changeSettings({ paymentResult: "SUCCESS" });
    expect(await t.status()).toBe("PAID");
    await t.payments.pay(t.bookingId);
    expect(await t.attempts()).toBe(first);
  });

  it("takes money once when Pay is sent twice at the same moment", async () => {
    const t = await finished();
    await Promise.all([t.payments.pay(t.bookingId), t.payments.pay(t.bookingId)]);
    const db = JSON.parse(t.rawData() ?? "{}");
    expect(db.payments.filter((p: { bookingId: string }) => p.bookingId === t.bookingId)).toHaveLength(1);
  });
});

describe("privacy", () => {
  it("shows a customer only the driver's name, phone and rating", async () => {
    const t = await start();
    t.passTime(SEARCH_MS);
    const { driver, vehicle } = await t.gateways.bookings.getBooking(t.bookingId);
    expect(Object.keys(driver ?? {}).sort()).toEqual(["name", "phone", "rating"]);
    expect(Object.keys(vehicle ?? {}).sort()).toEqual(["name", "plate"]);
  });

  it("hides the trip from other customers", async () => {
    const t = await start();
    t.demo.changeSettings({ userId: "user-2" });
    expect(await errorCode(t.trips.getCar(t.bookingId))).toBe("NOT_FOUND");
    expect(await errorCode(t.payments.pay(t.bookingId))).toBe("NOT_FOUND");
  });
});
