import type { Gateways } from "@car-rentals/core";
import { GatewayError } from "@car-rentals/core";
import { CabQuoteSchema, CentreSchema, HourlyQuoteSchema, PlaceOptionSchema, SelfDriveQuoteSchema, UserSchema, VehicleSchema, type TimeRange } from "@car-rentals/contracts";
import { expect, it } from "vitest";

export type ContractSetup = { gateways: Gateways; range: (startInHours: number, hours: number) => TimeRange };

const PICKUP = { label: "Pickup", lat: 12.97, lng: 77.57 };
const DROP = { label: "Drop", lat: 12.93, lng: 77.68 };

export async function errorCode(action: Promise<unknown>) {
  const error = await action.then(() => undefined, (e: unknown) => e);
  expect(error).toBeInstanceOf(GatewayError);
  return error instanceof GatewayError ? error.details.code : undefined;
}

/**
 * Rules every set of gateways must follow. The HTTP gateways must pass these later too.
 * `setUp` must log in a customer with an approved licence.
 */
export function describeGatewayContract(setUp: () => ContractSetup) {
  it("returns data that matches the contracts", async () => {
    const { gateways, range } = setUp();
    UserSchema.parse(await gateways.session.getCurrentUser());
    PlaceOptionSchema.array().min(2).parse(await gateways.places.listPlaces());
    const [centre] = CentreSchema.array().min(1).parse(await gateways.fleet.listCentres());
    const [vehicle] = VehicleSchema.array().min(1).parse(await gateways.fleet.searchVehicles({ range: range(500, 24) }));
    if (!centre || !vehicle) throw new Error("No sample data");
    expect(await gateways.fleet.getCentre(centre.id)).toEqual(centre);
    CabQuoteSchema.array().min(1).parse(await gateways.cab.getQuotes({ pickup: PICKUP, drop: DROP }));
    HourlyQuoteSchema.array().min(1).parse(await gateways.hourly.getQuotes({ pickup: PICKUP, range: range(500, 4), expectedKm: 40 }));
    SelfDriveQuoteSchema.parse(await gateways.selfDrive.getQuote({ vehicleId: vehicle.id, range: range(500, 24) }));
  });

  it("fails with the shared error shape", async () => {
    const { gateways, range } = setUp();
    expect(await errorCode(gateways.bookings.getBooking("missing"))).toBe("NOT_FOUND");
    expect(await errorCode(gateways.fleet.getVehicle("missing"))).toBe("NOT_FOUND");
    expect(await errorCode(gateways.hourly.getQuotes({ pickup: PICKUP, range: range(24, 0.75), expectedKm: 5 }))).toBe("VALIDATION_FAILED");
  });

  it("books and pays once, even when the request is sent again", async () => {
    const { gateways, range } = setUp();
    const [quote] = await gateways.hourly.getQuotes({ pickup: PICKUP, range: range(500, 4), expectedKm: 40 });
    if (!quote) throw new Error("No quote");
    const first = await gateways.hourly.createBooking({ quoteId: quote.id }, "book-1");
    const again = await gateways.hourly.createBooking({ quoteId: quote.id }, "book-1");
    expect(again.id).toBe(first.id);
    expect(first.state).toBe("PENDING_PAYMENT");
    expect(first.price).toEqual(quote.price);

    const payment = await gateways.payments.pay(first.id, "pay-1");
    expect((await gateways.payments.pay(first.id, "pay-1")).id).toBe(payment.id);
    expect(payment.amountPaise).toBe(first.price.totalPaise);
    expect(await errorCode(gateways.payments.pay(first.id, "pay-2"))).toBe("INVALID_STATE");
    expect(await errorCode(gateways.bookings.cancelBooking(first.id, "pay-1"))).toBe("IDEMPOTENCY_MISMATCH");
  });

  it("extends a paid hourly booking once per new end, and takes no money for it", async () => {
    const { gateways, range } = setUp();
    const [quote] = await gateways.hourly.getQuotes({ pickup: PICKUP, range: range(500, 4), expectedKm: 40 });
    if (!quote) throw new Error("No quote");
    const { id, range: booked } = await gateways.hourly.createBooking({ quoteId: quote.id }, "book-1");
    const later = { end: range(500, 6).end };
    expect(await errorCode(gateways.hourly.previewExtension(id, later))).toBe("INVALID_STATE");
    await gateways.payments.pay(id, "pay-1");

    const extension = await gateways.hourly.previewExtension(id, later);
    expect(extension.price.totalPaise - extension.extraPaise).toBe(quote.price.totalPaise);
    expect((await gateways.bookings.getBooking(id)).booking.range).toEqual(booked);

    const first = await gateways.hourly.extendBooking(id, later, "extend-1");
    expect(first).toMatchObject({ range: { start: booked.start, end: later.end }, price: extension.price });
    expect(await gateways.hourly.extendBooking(id, later, "extend-1")).toEqual(first);
    expect((await gateways.bookings.getBooking(id)).payment?.amountPaise).toBe(quote.price.totalPaise);

    expect(await errorCode(gateways.hourly.extendBooking(id, later, "extend-2"))).toBe("VALIDATION_FAILED");
    expect(await errorCode(gateways.hourly.previewExtension("missing", later))).toBe("NOT_FOUND");
  });

  it("returns the same cab quote again, and books it once", async () => {
    const { gateways } = setUp();
    const [quote] = await gateways.cab.getQuotes({ pickup: PICKUP, drop: DROP });
    if (!quote) throw new Error("No quote");
    expect(await gateways.cab.getQuote(quote.id)).toEqual(quote);
    expect(await errorCode(gateways.cab.getQuote("missing"))).toBe("NOT_FOUND");
    const booking = await gateways.cab.createBooking({ quoteId: quote.id }, "cab-1");
    expect((await gateways.cab.createBooking({ quoteId: quote.id }, "cab-1")).id).toBe(booking.id);
    expect(booking.price).toEqual(quote.price);
    expect(await gateways.tracking.getLocation(booking.id)).toBeNull();
    expect(await errorCode(gateways.tracking.getLocation("missing"))).toBe("NOT_FOUND");
    expect(await errorCode(gateways.bookings.rateTrip(booking.id, { stars: 5 }, "rate-1"))).toBe("INVALID_STATE");
  });

  it("never gives one car to two bookings", async () => {
    const { gateways, range } = setUp();
    const [vehicle] = await gateways.fleet.searchVehicles({ range: range(500, 24) });
    if (!vehicle) throw new Error("No vehicle");
    const request = { vehicleId: vehicle.id, range: range(500, 24) };
    const [a, b] = [await gateways.selfDrive.getQuote(request), await gateways.selfDrive.getQuote(request)];
    const results = await Promise.allSettled([
      gateways.selfDrive.createBooking({ quoteId: a.id }, "a"),
      gateways.selfDrive.createBooking({ quoteId: b.id }, "b"),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await gateways.fleet.searchVehicles({ range: range(510, 4) })).map((v) => v.id)).not.toContain(vehicle.id);
  });
}
