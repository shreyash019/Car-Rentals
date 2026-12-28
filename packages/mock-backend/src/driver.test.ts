import { createServices } from "@car-rentals/core";
import { describe, expect, it } from "vitest";
import { DatabaseSchema } from "./database";
import { describeDriverContract } from "./driver-contract";
import { errorCode } from "./gateway-contract";
import { START, setUp } from "./test-helpers";

const MINUTE = 60_000;
const [ARJUN, RAVI, PRIYA] = ["user-5", "user-9", "user-1"];

function start() {
  const t = setUp();
  const data = () => DatabaseSchema.parse(JSON.parse(t.rawData() ?? "null"));
  const booking = (id: string) => data().bookings.find((b) => b.id === id);
  return {
    ...t,
    ...createServices(t.gateways, () => START),
    data,
    booking,
    as: (userId: string) => t.demo.changeSettings({ userId }),
    sendRequest() {
      t.demo.sendTripRequest();
      return data().bookings.at(-1)?.id ?? "";
    },
    startCodeOf(id: string) {
      const found = booking(id);
      return (found && found.mode !== "SELF_DRIVE" && found.startCode) || "";
    },
  };
}

function asDriver(userId = ARJUN) {
  const t = start();
  t.as(userId);
  return t;
}

/** Priya books a cab, and drivers have to answer by themselves. */
async function withCab() {
  const t = start();
  t.demo.changeSettings({ driversAnswer: "WAIT" });
  const offers = await t.search.findCabOffers({ pickup: "station", drop: "market" });
  const { bookingId } = await t.cab.book(offers?.offers.find((o) => o.id === "HATCHBACK")?.quoteId ?? "");
  return { ...t, id: bookingId, state: () => t.booking(bookingId)?.state };
}

describe("driver contract", () => describeDriverContract(asDriver));

describe("a cab request", () => {
  it("goes from the customer to the driver and back, until it is paid", async () => {
    const t = await withCab();
    expect(await t.trips.get(t.id)).toMatchObject({ title: "Finding a driver" });
    t.as(ARJUN);
    const { request } = await t.driverTrips.getHome();
    expect(request).toMatchObject({ bookingId: t.id, pickup: "New Delhi Railway Station", drop: "Khan Market", toPickup: "About 4 min to the pickup" });
    await t.driverTrips.accept(t.id);
    expect((await t.driverTrips.getHome()).current).toMatchObject({ id: t.id, customer: "Priya", tab: "active" });
    expect(await t.driverTrips.getCar(t.id)).toMatchObject({ eta: "You arrive in about 4 min" });
    expect(await t.driverTrips.arrive(t.id)).toMatchObject({ step: "START", title: "Wait for Priya" });

    t.as(PRIYA);
    const seen = await t.trips.get(t.id);
    expect(seen).toMatchObject({ title: "Your driver is here", driver: { name: "Arjun Das" } });
    t.as(ARJUN);
    expect(await t.driverTrips.start(t.id, { code: seen?.startCode ?? "" })).toMatchObject({ step: "FINISH", canCancel: false });
    const done = await t.driverTrips.finish(t.id);
    expect(done).toMatchObject({ title: "Trip finished", step: undefined, phone: undefined });
    // 40% of the 80% that the partner gets.
    const base = t.booking(t.id)?.price.totalPaise ?? 0;
    expect(done.earning).toEqual({ label: "You earned", amount: Math.round(base * 0.8 * 0.4) / 100 });
    expect(request?.earn).toBe(done.earning?.amount);

    t.as("user-4");
    expect((await t.partnerWork.getBooking(t.id)).earning).toMatchObject({ label: "You will earn about", driverNote: expect.stringContaining("goes to the driver") });
    t.as(PRIYA);
    expect((await t.payments.getCheckout(t.id)).status).toBe("READY");
  });

  it("goes to the next driver after a no or after 60 seconds, and never back", async () => {
    const t = await withCab();
    const asked = () => t.data().driverSearches.find((s) => s.bookingId === t.id)?.request?.driverId;
    expect(asked()).toBe("driver-1");
    t.as(ARJUN);
    await t.driverTrips.refuse(t.id);
    const second = asked();
    expect(second).not.toBe("driver-1");
    t.passTime(61_000);
    expect((await t.driverTrips.getHome()).request).toBeUndefined();
    expect([undefined, "driver-1", second]).not.toContain(asked());
    expect(await errorCode(t.gateways.driverTrips.answerRequest(t.id, { accept: true }))).toBe("REQUEST_CLOSED");
  });

  it("goes to a sample driver when the demo stops waiting for an answer", async () => {
    const t = await withCab();
    t.demo.changeSettings({ driversAnswer: "AUTO" });
    t.passTime(10_000);
    t.as(PRIYA);
    expect(await t.trips.get(t.id)).toMatchObject({ title: "Your driver is on the way" });
  });

  it("ends without a driver when everybody has said no", async () => {
    const t = await withCab();
    t.as(PRIYA);
    for (let i = 0; i < 20 && t.state() === "SEARCHING_DRIVER"; i++) {
      t.passTime(61_000);
      await t.trips.get(t.id);
    }
    expect(t.state()).toBe("NO_DRIVER_FOUND");
    expect(t.data().driverSearches).toEqual([]);
  });

  it("disappears when the customer cancels, and when the driver goes offline", async () => {
    const t = await withCab();
    await t.bookings.cancel(t.id);
    t.as(ARJUN);
    expect((await t.driverTrips.getHome()).request).toBeUndefined();

    t.sendRequest();
    expect((await t.driverTrips.getHome()).request).toBeDefined();
    await t.driver.setOnline(false);
    expect(await t.driverTrips.getHome()).toMatchObject({ isOnline: false, request: undefined });
    expect(t.demo.getSnapshot().canSendRequest).toBe(false);
  });

  it("looks for another driver after a cancellation, but not the same one", async () => {
    const t = await withCab();
    t.as(ARJUN);
    await t.driverTrips.accept(t.id);
    await t.driverTrips.cancel(await t.driverTrips.get(t.id));
    expect(t.state()).toBe("SEARCHING_DRIVER");
    expect(t.data().driverSearches[0]?.request?.driverId).not.toBe("driver-1");
    t.as(PRIYA);
    expect(await t.trips.get(t.id)).toMatchObject({ title: "Finding another driver", driver: undefined });
  });

  it("isn't sent to a driver whose trip takes longer than planned", async () => {
    const t = asDriver();
    const id = t.sendRequest();
    await t.driverTrips.accept(id);
    t.passTime(5 * 60 * MINUTE);
    expect((await t.driverTrips.getHome()).current?.id).toBe(id);
    expect(t.demo.getSnapshot().canSendRequest).toBe(false);
  });
});

describe("an hourly trip", () => {
  /** Ravi drives booking-13: it starts in 15 minutes and takes 6 hours, with 60 km. */
  const ID = "booking-13";

  it("starts with the code, and ends with the km of the driver", async () => {
    const t = asDriver(RAVI);
    expect((await t.driverTrips.getHome()).next).toMatchObject([{ id: ID, tab: "upcoming" }]);
    expect(await t.driverTrips.get(ID)).toMatchObject({ step: "START", needsKm: true });
    expect(await errorCode(t.gateways.driverTrips.arrive(ID))).toBe("INVALID_STATE");
    await t.driverTrips.start(ID, { code: "7350" });
    expect(await errorCode(t.gateways.driverTrips.finish(ID, {}))).toBe("VALIDATION_FAILED");
    const done = await t.driverTrips.finish(ID, { km: "75" });
    expect(done.facts).toContainEqual({ label: "Distance driven", value: "75 km" });
    t.as("user-2");
    // 15 km more than booked.
    const { booking } = await t.gateways.bookings.getBooking(ID);
    expect(booking).toMatchObject({ state: "COMPLETED", finalBill: { usedKm: 75, usedMinutes: 360 } });
    expect((await t.payments.getCheckout(ID)).status).toBe("READY");
  });

  it("can't start earlier than 30 minutes before its time", async () => {
    const t = asDriver(RAVI);
    t.editData((db) => {
      const booking = db.bookings.find((b) => b.id === ID);
      if (booking) booking.range.start = new Date(START.getTime() + 31 * MINUTE).toISOString();
    });
    expect(await t.driverTrips.get(ID)).toMatchObject({ step: "WAIT", canCancel: true });
    expect(await errorCode(t.gateways.driverTrips.start(ID, { startCode: "7350" }))).toBe("INVALID_STATE");
    t.passTime(MINUTE);
    await t.driverTrips.start(ID, { code: "7350" });
    expect(t.booking(ID)?.state).toBe("IN_PROGRESS");
  });

  it("goes to another driver of the same partner, with a new code", async () => {
    const t = asDriver(RAVI);
    const { timeline } = await t.driverTrips.get(ID);
    await t.driverTrips.cancel(await t.driverTrips.get(ID));
    expect(await errorCode(t.gateways.driverTrips.getTrip(ID))).toBe("NOT_FOUND");
    const booking = t.booking(ID);
    expect(booking).toMatchObject({ state: "DRIVER_ASSIGNED", driverId: "driver-1", vehicleId: "vehicle-13" });
    expect(booking?.timeline).toHaveLength(timeline.length);
    expect(t.startCodeOf(ID)).not.toBe("7350");
  });

  it("is cancelled with all the money back when nobody else is free", async () => {
    const t = asDriver(RAVI);
    t.editData((db) => {
      for (const driver of db.drivers) if (driver.id !== "driver-5") driver.isOnline = false;
    });
    await t.driverTrips.cancel(await t.driverTrips.get(ID));
    expect(t.booking(ID)).toMatchObject({ state: "CANCELLED", cancelReason: "NO_DRIVER" });
    expect(t.data().payments.find((p) => p.bookingId === ID)).toMatchObject({ state: "REFUNDED" });
  });
});

describe("the account of a driver", () => {
  it("sends the licence again after a rejection, and then goes online", async () => {
    const t = asDriver();
    t.editData((db) => {
      for (const driver of db.drivers) if (driver.id === "driver-1") Object.assign(driver, { state: "REJECTED", isOnline: false, rejectionReason: "It has expired." });
    });
    const { check, facts } = await t.driver.getAccount();
    expect(check).toMatchObject({ message: "It has expired.", canEdit: true });
    expect(facts).toContainEqual({ label: "Partner", value: expect.any(String) });
    expect(await errorCode(t.gateways.driver.setOnline({ isOnline: true }))).toBe("INVALID_STATE");
    await t.driver.savePaper(check.subject, "DRIVING_LICENCE", "new.pdf");
    await t.driver.sendForCheck(check.subject);
    expect((await t.driver.getAccount()).check).toMatchObject({ title: "We have your licence", isBeingChecked: true });
    t.demo.reviewCheck({ type: "DRIVER", id: "driver-1" }, true);
    await t.driver.setOnline(true);
    expect(await t.driverTrips.getHome()).toMatchObject({ isApproved: true, isOnline: true });
  });

  it("is closed for everybody else", async () => {
    const t = start();
    expect(await errorCode(t.gateways.driverTrips.getHome())).toBe("FORBIDDEN");
    t.demo.changeSettings({ userId: null });
    expect(await errorCode(t.gateways.driver.getAccount())).toBe("UNAUTHENTICATED");
  });

  it("shows weekly earnings", async () => {
    const { share, earnings, money, payouts } = await asDriver().driverTrips.getEarnings();
    expect(share).toBe("40%");
    expect(earnings).toContainEqual(expect.objectContaining({ bookingId: "booking-7", modeLabel: "Cab" }));
    const paidOut = payouts.reduce((sum, p) => sum + p.amount, 0);
    expect(money.cards[0]?.amount).toBeCloseTo(paidOut);
    expect(paidOut).toBeGreaterThan(0);
  });
});
