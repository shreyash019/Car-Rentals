import { createServices } from "@car-rentals/core";
import { describe, expect, it } from "vitest";
import type { DemoSettings } from "./database";
import { errorCode } from "./gateway-contract";
import { START, setUp } from "./test-helpers";

// Booking a car to drive yourself through the services, on the mock backend. START is 10 January 2027, 11:30 am in the city.

const TIMES = { centre: "", start: "2027-02-01T10:00", end: "2027-02-03T10:00" };
const CAR = "vehicle-14";
const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

function start() {
  const t = setUp();
  return { ...t, ...createServices(t.gateways, () => START) };
}

async function book() {
  const t = start();
  const offer = await t.selfDrive.getOffer(CAR, TIMES);
  if (!offer) throw new Error("No price");
  const { bookingId } = await t.selfDrive.book(offer.quoteId);
  return { ...t, offer, bookingId, booking: () => t.bookings.get(bookingId), next: () => t.demo.advanceBooking(bookingId) };
}

async function paid() {
  const t = await book();
  await t.payments.pay(t.bookingId);
  return t;
}

describe("find a car", () => {
  it("shows a car with its centre and taken days, without saying who has it", async () => {
    const t = await paid();
    const car = await t.selfDrive.getCar(CAR);
    expect(car).toMatchObject({ id: CAR, today: "2027-01-10", centre: { name: expect.any(String) } });
    expect(car.taken).toContainEqual({ start: "2027-02-01", end: "2027-02-03" });
    const [time] = await t.gateways.fleet.getBusyTimes(CAR);
    expect(Object.keys(time ?? {}).sort()).toEqual(["end", "start"]);
  });

  it("keeps an overdue car out of the calendar for a long time", async () => {
    const t = start();
    let overdue = "";
    t.editData((db) => void (overdue = db.bookings.find((b) => b.state === "OVERDUE")?.vehicleId ?? ""));
    const [taken] = (await t.selfDrive.getCar(overdue)).taken;
    expect(taken?.end).toBe("2028-01-10");
  });

  it("refuses times when the centre is closed, and leaves those cars out of the search", async () => {
    const t = start();
    const night = { ...TIMES, start: "2027-02-01T02:00" };
    expect(await errorCode(t.selfDrive.getOffer(CAR, night))).toBe("CENTRE_CLOSED");
    const found = await t.search.findCars(night);
    expect(new Set(found?.cars.map((c) => c.centre))).toEqual(new Set(["Airport Centre"]));
  });

  it("lists every car of one centre without times", async () => {
    const t = start();
    const { name } = await t.centres.get("centre-2");
    const found = await t.search.findCars({ centre: "centre-2" });
    expect(found?.when).toBeUndefined();
    expect(found?.cars.length).toBeGreaterThan(0);
    expect(found?.cars.every((c) => c.centre === name)).toBe(true);
    expect((await t.centres.get("centre-2")).cars).toHaveLength(found?.cars.length ?? 0);
  });

  it("gives no price for a start that has passed", async () => {
    expect(await start().selfDrive.getOffer(CAR, { ...TIMES, start: "2027-01-10T10:00" })).toBeNull();
  });
});

describe("book and return a car", () => {
  it("takes the rental and the deposit together", async () => {
    const t = await book();
    expect(t.offer).toMatchObject({ when: "1 Feb 2027, 10:00 am – 3 Feb 2027, 10:00 am", validUntil: "11:40 am" });
    expect(t.offer.depositNote).toBe(
      "You get ₹4,900 of the ₹5,000 deposit back if you return the car on time, undamaged and with the same fuel. ₹100 is always kept. A late return costs ₹500 for each day that has started. Missing fuel costs ₹400 for each eighth of a tank.",
    );
    const checkout = await t.payments.getCheckout(t.bookingId);
    expect(checkout).toMatchObject({ status: "READY", stage: "BEFORE_TRIP", payBy: "11:40 am", priceNote: t.offer.depositNote });
    expect(checkout.price.total).toBe(t.offer.price.total);
    expect(checkout.facts.map((f) => f.label)).toEqual(["When", "Centre", "Address", "Opening hours", "Car"]);
  });

  it("goes from the payment to the deposit refund", async () => {
    const t = await paid();
    const messages = [(await t.booking()).message];
    for (let i = 0; i < 5; i++) {
      t.next();
      messages.push((await t.booking()).message);
    }
    expect(messages[0]).toContain("Bring your original driving licence.");
    expect(messages[2]).toContain("by 3 Feb 2027, 10:00 am, with the same amount of fuel");
    expect(messages[4]).toBe("₹4,900 of your deposit is on its way back to you.");
    const done = await t.booking();
    expect(done).toMatchObject({ state: { label: "Completed" }, priceNote: undefined, deposit: { state: { label: "Refunded" }, refunded: 4900 } });
    expect(done.deposit?.result?.lines.map((l) => l.amount)).toEqual([5000, -100]);
  });

  it.each<[DemoSettings["carReturn"], string[], number]>([
    ["LATE", ["LATE_RETURN"], 4400],
    ["LESS_FUEL", ["MISSING_FUEL"], 4100],
    ["DAMAGED", ["DAMAGE"], 2900],
    ["BADLY_DAMAGED", ["DAMAGE"], 0],
  ])("takes the cost from the deposit, never more: %s", async (carReturn, reasons, back) => {
    const t = await paid();
    t.demo.changeSettings({ carReturn });
    for (let i = 0; i < 3; i++) t.next();
    // An overdue car can't come back on time any more, and has one more state.
    expect((await t.booking()).priceNote).toBeUndefined();
    for (let i = 0; i < (carReturn === "LATE" ? 3 : 2); i++) t.next();
    const { state, deposit, message, timeline } = await t.booking();
    expect(state.label).toBe("Completed");
    expect(deposit?.result?.lines.slice(2).map((l) => l.id)).toEqual(reasons);
    expect(deposit?.result?.total).toBe(back);
    expect(deposit?.state.label).toBe(back > 0 ? "Refunded" : "Used for charges");
    expect(message).toContain(back > 0 ? `₹${back.toLocaleString("en-IN")}` : "used your whole deposit");
    expect(timeline.some((entry) => entry.title === "Return overdue")).toBe(carReturn === "LATE");
  });

  it("keeps the rental but returns the deposit when nobody collects the car", async () => {
    const t = await paid();
    t.passTime(25 * DAY_MS);
    const { state, message, deposit, payment } = await t.booking();
    expect(state.label).toBe("Not picked up");
    expect(message).toContain("you get your deposit of ₹5,000 back");
    expect(deposit).toMatchObject({ state: { label: "Refunded" }, refunded: 5000 });
    expect(payment?.state.label).toBe("Partly refunded");
    // The car is free again.
    expect((await t.selfDrive.getCar(CAR)).taken).not.toContainEqual({ start: "2027-02-01", end: "2027-02-03" });
  });

  it("gives everything back when the booking is cancelled before the pick-up", async () => {
    const t = await paid();
    expect((await t.booking()).cancelNote).toContain("back");
    await t.bookings.cancel(t.bookingId);
    expect(await t.booking()).toMatchObject({ cancelNote: undefined, deposit: { refunded: 5000 }, message: expect.stringMatching(/^You get ₹.+ back\.$/) });
  });
});

describe("driving licence", () => {
  it("is sent, checked, rejected, sent again and approved", async () => {
    const t = start();
    t.demo.changeSettings({ userId: "user-3" });
    const { quoteId } = (await t.selfDrive.getOffer(CAR, TIMES)) ?? { quoteId: "" };
    expect(await errorCode(t.selfDrive.book(quoteId))).toBe("LICENCE_NOT_APPROVED");
    expect(await t.licence.get()).toMatchObject({ canUpload: true, state: { label: "Not approved" }, message: "The photo is blurred. Please upload a clear one." });

    expect(await t.licence.submit("new-licence.jpg")).toMatchObject({ canUpload: false, isBeingChecked: true, file: { name: "new-licence.jpg" } });
    t.passTime(5000);
    expect((await t.licence.get()).title).toBe("We're checking your licence");
    t.demo.reviewLicence(false);
    expect((await t.licence.get()).message).toContain("expiry date");

    t.passTime(1000);
    await t.licence.submit("better-licence.jpg");
    t.demo.reviewLicence(true);
    expect(await t.licence.get()).toMatchObject({ isApproved: true, canUpload: false });
    expect((await t.selfDrive.book(quoteId)).bookingId).toMatch(/^booking-/);
  });

  it("does nothing when it is sent again while it is being checked", async () => {
    const t = start();
    t.demo.changeSettings({ userId: "user-2" });
    const before = await t.licence.get();
    expect(await t.licence.submit("other.jpg")).toEqual(before);
  });
});
