import { describe, expect, it, vi } from "vitest";
import { STORAGE_KEY, createMemoryStore, createSafeStore } from "./database";
import { describeGatewayContract, errorCode } from "./gateway-contract";
import { PLACES } from "./seed";
import { setUp } from "./test-helpers";

const MINUTE = 60_000;
const TRIP = { pickup: PLACES.station, drop: PLACES.market };

describe("gateway contract", () => describeGatewayContract(setUp));

async function bookHourly(t: ReturnType<typeof setUp>, start = 500) {
  const [quote] = await t.gateways.hourly.getQuotes({ pickup: PLACES.airport, range: t.range(start, 4), expectedKm: 40 });
  if (!quote) throw new Error("No quote");
  return t.gateways.hourly.createBooking({ quoteId: quote.id }, `book-${start}`);
}
async function bookSelfDrive(t: ReturnType<typeof setUp>) {
  const quote = await t.gateways.selfDrive.getQuote({ vehicleId: "vehicle-14", range: t.range(500, 48) });
  return t.gateways.selfDrive.createBooking({ quoteId: quote.id }, "book-self");
}
async function bookCab(t: ReturnType<typeof setUp>) {
  const [quote] = await t.gateways.cab.getQuotes(TRIP);
  if (!quote) throw new Error("No quote");
  return t.gateways.cab.createBooking({ quoteId: quote.id }, "book-cab");
}

describe("cab", () => {
  it("finds a driver after a few seconds, then runs to the end and is paid last", async () => {
    const t = setUp();
    const { id, state } = await bookCab(t);
    expect(state).toBe("SEARCHING_DRIVER");
    t.passTime(7000);
    const { booking } = await t.gateways.bookings.getBooking(id);
    expect(booking).toMatchObject({ state: "DRIVER_ASSIGNED", startCode: expect.stringMatching(/^\d{4}$/) });
    expect(await errorCode(t.gateways.payments.pay(id, "early"))).toBe("INVALID_STATE");
    for (let i = 0; i < 3; i++) t.demo.advanceBooking(id);
    expect((await t.gateways.payments.pay(id, "pay")).state).toBe("SUCCEEDED");
  });

  it("can end without a driver", async () => {
    const t = setUp();
    t.demo.changeSettings({ noDriverFound: true });
    const { id } = await bookCab(t);
    t.passTime(7000);
    expect((await t.gateways.bookings.getBooking(id)).booking.state).toBe("NO_DRIVER_FOUND");
  });
});

describe("payment", () => {
  it("stays PROCESSING while unclear, keeps the car, and settles later", async () => {
    const t = setUp();
    t.demo.changeSettings({ paymentResult: "UNCLEAR" });
    const { id } = await bookHourly(t);
    const payment = await t.gateways.payments.pay(id, "pay");
    expect(payment.state).toBe("PROCESSING");
    t.passTime(60 * MINUTE);
    expect((await t.gateways.bookings.getBooking(id)).booking.state).toBe("PENDING_PAYMENT");
    expect(await errorCode(t.gateways.bookings.cancelBooking(id, "cancel"))).toBe("INVALID_STATE");
    t.demo.changeSettings({ paymentResult: "SUCCESS" });
    expect((await t.gateways.payments.getPayment(payment.id)).state).toBe("SUCCEEDED");
    expect((await t.gateways.bookings.getBooking(id)).booking.state).toBe("CONFIRMED");
  });

  it("can be tried again after it fails", async () => {
    const t = setUp();
    t.demo.changeSettings({ paymentResult: "FAILURE" });
    const { id } = await bookHourly(t);
    expect((await t.gateways.payments.pay(id, "pay-1")).state).toBe("FAILED");
    t.demo.changeSettings({ paymentResult: "SUCCESS" });
    expect((await t.gateways.payments.pay(id, "pay-2")).state).toBe("SUCCEEDED");
  });

  it("takes no money when the car is gone", async () => {
    const t = setUp();
    const { id } = await bookHourly(t);
    t.demo.changeSettings({ carTakenDuringCheckout: true });
    expect(await errorCode(t.gateways.payments.pay(id, "pay"))).toBe("VEHICLE_UNAVAILABLE");
    expect(await t.gateways.bookings.getBooking(id)).toMatchObject({ booking: { state: "EXPIRED" }, payment: undefined });
  });
});

describe("time limits", () => {
  it("frees the car when the hold ends", async () => {
    const t = setUp();
    const { id, vehicleId } = await bookHourly(t);
    const isFree = async () => (await t.gateways.fleet.searchVehicles({ range: t.range(500, 4) })).some((v) => v.id === vehicleId);
    expect(await isFree()).toBe(false);
    t.passTime(11 * MINUTE);
    expect((await t.gateways.bookings.getBooking(id)).booking.state).toBe("EXPIRED");
    expect(await isFree()).toBe(true);
  });

  it("refuses an expired quote", async () => {
    const t = setUp();
    const quote = await t.gateways.selfDrive.getQuote({ vehicleId: "vehicle-14", range: t.range(500, 24) });
    t.passTime(11 * MINUTE);
    expect(await errorCode(t.gateways.selfDrive.createBooking({ quoteId: quote.id }, "k"))).toBe("QUOTE_EXPIRED");
  });
});

describe("self-drive", () => {
  it("needs an approved licence", async () => {
    const t = setUp();
    t.demo.changeSettings({ userId: "user-2" });
    expect(await errorCode(bookSelfDrive(t))).toBe("LICENCE_NOT_APPROVED");
  });

  it("holds the deposit, then refunds it after the deduction", async () => {
    const t = setUp();
    const { id } = await bookSelfDrive(t);
    await t.gateways.payments.pay(id, "pay");
    expect((await t.gateways.bookings.getBooking(id)).deposit?.state).toBe("HELD");
    for (let i = 0; i < 4; i++) t.demo.advanceBooking(id);
    expect(await t.gateways.bookings.getBooking(id)).toMatchObject({ booking: { state: "INSPECTED" }, deposit: { state: "REFUND_PENDING" } });
    t.demo.advanceBooking(id);
    expect(await t.gateways.bookings.getBooking(id)).toMatchObject({
      booking: { state: "COMPLETED" },
      deposit: { state: "REFUNDED", refundedPaise: 4_900_00 },
      payment: { state: "PARTIALLY_REFUNDED", refundedPaise: 4_900_00 },
    });
  });

  it("gives everything back when cancelled", async () => {
    const t = setUp();
    const { id, price } = await bookSelfDrive(t);
    await t.gateways.payments.pay(id, "pay");
    expect(await t.gateways.bookings.cancelBooking(id, "cancel")).toMatchObject({
      booking: { state: "CANCELLED" },
      deposit: { state: "REFUNDED", refundedPaise: 5_000_00 },
      payment: { state: "REFUNDED", refundedPaise: price.totalPaise },
    });
    expect(() => t.demo.advanceBooking(id)).toThrow();
  });
});

describe("who can see what", () => {
  it("shows each user only their own bookings", async () => {
    const t = setUp();
    const listAs = async (userId: string) => {
      t.demo.changeSettings({ userId });
      return t.gateways.bookings.listBookings({});
    };
    expect((await listAs("user-1")).every((b) => b.customerId === "user-1")).toBe(true);
    expect((await listAs("user-7")).every((b) => b.mode === "SELF_DRIVE" && b.centreId === "centre-1")).toBe(true);
    expect((await listAs("user-7")).length).toBeGreaterThan(0);
    expect(await listAs("user-6")).toHaveLength(30);
    t.demo.changeSettings({ userId: "user-2" });
    expect(await errorCode(t.gateways.bookings.getBooking("booking-3"))).toBe("NOT_FOUND");
  });

  it("lets only customers book", async () => {
    const t = setUp();
    t.demo.changeSettings({ userId: "user-6" });
    expect(await errorCode(bookCab(t))).toBe("FORBIDDEN");
  });
});

describe("storage", () => {
  it.each(["not json", "{}", JSON.stringify({ version: 0 }), "null"])("replaces broken or old data: %s", async (bad) => {
    const t = setUp();
    t.store.setItem(STORAGE_KEY, bad);
    t.demo.changeSettings({ userId: "user-6" });
    expect(await t.gateways.bookings.listBookings({})).toHaveLength(30);
  });

  it("keeps working in memory when storage is blocked or full", () => {
    const blocked = createSafeStore(() => {
      throw new Error("blocked");
    });
    const full = createSafeStore(() => ({ ...createMemoryStore(), setItem: () => { throw new Error("full"); } }));
    for (const store of [blocked, full]) {
      store.setItem("a", "1");
      expect(store.getItem("a")).toBe("1");
    }
  });

  it("changes nothing when a request fails", async () => {
    const t = setUp();
    await t.gateways.bookings.listBookings({});
    const before = t.rawData();
    await errorCode(t.gateways.bookings.cancelBooking("booking-6", "k"));
    expect(t.rawData()).toBe(before);
  });
});

describe("demo controls", () => {
  it("asks screens to reload for real changes, but not for new quotes", async () => {
    const t = setUp();
    const listener = vi.fn();
    t.demo.subscribe(listener);
    const { revision } = t.demo.getSnapshot();
    await t.gateways.cab.getQuotes(TRIP);
    expect(t.demo.getSnapshot().revision).toBe(revision);
    await bookCab(t);
    expect(t.demo.getSnapshot().revision).toBeGreaterThan(revision);
    expect(listener).toHaveBeenCalled();
    expect(t.demo.getSnapshot()).toBe(t.demo.getSnapshot());
  });

  it("slows requests down and resets", async () => {
    const t = setUp();
    t.demo.changeSettings({ slowNetwork: true });
    await t.gateways.session.getCurrentUser();
    t.demo.reset();
    await t.gateways.session.getCurrentUser();
    expect(t.delays).toEqual([3000, 400]);
  });
});
