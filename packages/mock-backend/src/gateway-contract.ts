import type { Gateways } from "@car-rentals/core";
import { GatewayError } from "@car-rentals/core";
import { CabQuoteSchema, CentreSchema, DocumentRecordSchema, HourlyQuoteSchema, NotificationSchema, OfferSchema, PaymentRecordSchema, PlaceOptionSchema, RatesSchema, SelfDriveQuoteSchema, TripRouteSchema, UserSchema, VehicleSchema, type TimeRange } from "@car-rentals/contracts";
import { expect, it } from "vitest";

export type ContractSetup = { gateways: Gateways; range: (startInHours: number, hours: number) => TimeRange };

const PICKUP = { label: "Pickup", lat: 28.64, lng: 77.22 };
const DROP = { label: "Drop", lat: 28.57, lng: 77.32 };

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
    TripRouteSchema.parse(await gateways.cab.getRoute({ pickup: PICKUP, drop: DROP }));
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
    const failed = new Promise<never>((_, reject) => void gateways.tracking.subscribe("missing", () => {}, reject));
    expect(await errorCode(failed)).toBe("NOT_FOUND");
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

  it("shows when a car is taken, but not by whom", async () => {
    const { gateways, range } = setUp();
    const [vehicle] = await gateways.fleet.searchVehicles({ range: range(500, 24) });
    if (!vehicle) throw new Error("No vehicle");
    const quote = await gateways.selfDrive.getQuote({ vehicleId: vehicle.id, range: range(500, 24) });
    const { id } = await gateways.selfDrive.createBooking({ quoteId: quote.id }, "busy-1");
    expect(await gateways.fleet.getBusyTimes(vehicle.id)).toContainEqual(range(500, 24));
    expect((await gateways.bookings.getBooking(id)).centre?.id).toBe(vehicle.centreId);
    expect(await errorCode(gateways.selfDrive.getQuote({ vehicleId: vehicle.id, range: range(500, 24) }))).toBe("VEHICLE_UNAVAILABLE");
  });

  it("returns the licence of the customer, and takes no new one once it is approved", async () => {
    const { gateways } = setUp();
    const licence = DocumentRecordSchema.parse(await gateways.documents.getLicence());
    expect(licence).toMatchObject({ kind: "DRIVING_LICENCE", state: "APPROVED" });
    expect(await errorCode(gateways.documents.submitLicence({ fileName: "new.jpg" }, "licence-1"))).toBe("INVALID_STATE");
    expect(await errorCode(gateways.documents.submitLicence({ fileName: "" }, "licence-2"))).toBe("VALIDATION_FAILED");
  });

  it("changes the name and phone of the customer, but nothing else", async () => {
    const { gateways } = setUp();
    const before = await gateways.session.getCurrentUser();
    const saved = await gateways.session.updateProfile({ name: "  New Name ", phone: "+915550009999" });
    expect(saved).toEqual({ ...before, name: "New Name", phone: "+915550009999" });
    expect(await gateways.session.getCurrentUser()).toEqual(saved);
    expect(await errorCode(gateways.session.updateProfile({ name: "N", phone: "5550009999" }))).toBe("VALIDATION_FAILED");
  });

  it("lists payments, newest first", async () => {
    const { gateways, range } = setUp();
    const [quote] = await gateways.hourly.getQuotes({ pickup: PICKUP, range: range(500, 4), expectedKm: 40 });
    if (!quote) throw new Error("No quote");
    const booking = await gateways.hourly.createBooking({ quoteId: quote.id }, "book-1");
    const payment = await gateways.payments.pay(booking.id, "pay-1");
    const records = PaymentRecordSchema.array().parse(await gateways.payments.listPayments());
    expect(records.map((r) => r.payment.id)).toContain(payment.id);
    const times = records.map((r) => Date.parse(r.payment.createdAt));
    expect(times).toEqual([...times].sort((a, b) => b - a));
  });

  it("tells about a payment, and remembers what was read", async () => {
    const { gateways, range } = setUp();
    const [quote] = await gateways.hourly.getQuotes({ pickup: PICKUP, range: range(500, 4), expectedKm: 40 });
    if (!quote) throw new Error("No quote");
    const { id } = await gateways.hourly.createBooking({ quoteId: quote.id }, "book-1");
    await gateways.payments.pay(id, "pay-1");
    const find = async () => {
      const all = NotificationSchema.array().parse(await gateways.notifications.listNotifications());
      return all.find((n) => n.type === "PAYMENT" && n.bookingId === id);
    };
    const message = await find();
    if (!message) throw new Error("No message");
    expect(message).toMatchObject({ result: "PAID", amountPaise: quote.price.totalPaise, isRead: false });
    await gateways.notifications.markRead({ notificationIds: [message.id, "missing"] });
    await gateways.notifications.markRead({ notificationIds: [message.id] });
    expect(await find()).toEqual({ ...message, isRead: true });
  });

  it("saves how the customer wants to be reached", async () => {
    const { gateways } = setUp();
    const { sms } = await gateways.notifications.getPreferences();
    const next = { email: false, sms: !sms, offers: true };
    expect(await gateways.notifications.savePreferences(next)).toEqual(next);
    expect(await gateways.notifications.getPreferences()).toEqual(next);
  });

  it("shows rates and offers to everyone", async () => {
    const { gateways } = setUp();
    await gateways.session.logout();
    RatesSchema.parse(await gateways.info.getRates());
    OfferSchema.array().parse(await gateways.info.listOffers());
    expect(await errorCode(gateways.notifications.listNotifications())).toBe("UNAUTHENTICATED");
    expect(await errorCode(gateways.payments.listPayments())).toBe("UNAUTHENTICATED");
  });
}
