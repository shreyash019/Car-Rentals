import { VehicleInputSchema } from "@car-rentals/contracts";
import { createServices } from "@car-rentals/core";
import { describe, expect, it } from "vitest";
import { DatabaseSchema } from "./database";
import { errorCode } from "./gateway-contract";
import { describePartnerContract } from "./partner-contract";
import { START, setUp } from "./test-helpers";

const HOUR_MS = 3_600_000;
/** 00:00 in the city on the day of START. */
const DAY_START = Date.parse("2027-01-09T18:30:00.000Z");
const days = (from: number, count: number) => ({
  start: new Date(DAY_START + from * 24 * HOUR_MS).toISOString(),
  end: new Date(DAY_START + (from + count) * 24 * HOUR_MS).toISOString(),
});

/** Logged in as the partner of cars 1, 5, 9, 13 and 17. */
function asPartner(userId = "user-4") {
  const t = setUp();
  t.demo.changeSettings({ userId });
  return { ...t, days, ...createServices(t.gateways, () => START) };
}

describe("partner contract", () => describePartnerContract(asPartner));

describe("a new partner", () => {
  async function signUp() {
    const t = asPartner();
    const form = { name: "Omar Aziz", email: "omar@example.com", countryCode: "+91", phone: "5550003333", password: "Demo@1234", confirmPassword: "Demo@1234", acceptTerms: true };
    const { verificationId } = await t.session.register(form, "PARTNER");
    expect((await t.session.verifyRegistration(verificationId, { code: "123456" })).role).toBe("PARTNER");
    return t;
  }

  it("goes from the account to a car that customers can find", async () => {
    const t = await signUp();
    let account = await t.partner.getAccount();
    expect(account).toMatchObject({ step: "DETAILS", form: { contactName: "Omar Aziz", phone: "5550003333" } });
    await t.partner.savePaper(account.check.subject, "BUSINESS_REGISTRATION", "business.pdf");
    expect(await errorCode(t.gateways.partner.submitForCheck(account.check.subject))).toBe("VALIDATION_FAILED");

    account = await t.partner.saveBusiness({ ...account.form, name: "Aziz Cars", address: "9 Test Street" });
    expect(account).toMatchObject({ step: "PAPERS", check: { canSend: true } });
    await t.partner.sendForCheck(account.check.subject);
    expect(await t.partner.getAccount()).toMatchObject({ step: "DONE", check: { state: { label: "Sent" }, canEdit: false } });

    const { centres } = await t.partnerCars.getFormOptions();
    const { vehicleId } = await t.partnerCars.create({
      name: "Honda Amaze", type: "SEDAN", plate: "XX 00 ZZ 0001", year: "2025", seats: "5", transmission: "MANUAL", fuel: "PETROL", centreId: centres[0]?.value ?? "", dailyRate: "1400",
    });
    const { check } = await t.partnerCars.get(vehicleId);
    await t.partner.savePaper(check.subject, "INSURANCE", "insurance.pdf");
    await t.partner.savePaper(check.subject, "VEHICLE_REGISTRATION", "registration.pdf");
    await t.partner.sendForCheck(check.subject);

    const isFound = async () => (await t.gateways.fleet.searchVehicles({})).some((v) => v.id === vehicleId);
    t.demo.reviewCheck(check.subject, true);
    expect((await t.partnerCars.get(vehicleId)).check.isApproved).toBe(true);
    expect(await isFound()).toBe(false);
    t.demo.reviewCheck(account.check.subject, true);
    expect(await isFound()).toBe(true);
    expect((await t.partnerWork.getDashboard()).cars).toEqual({ listed: 1, all: 1 });
  });

  it("is checked after a moment, can be refused, and can send everything again", async () => {
    const t = asPartner("user-8");
    const { check } = await t.partner.getAccount();
    expect(check.state.label).toBe("Being checked");
    t.demo.reviewCheck(check.subject, false);
    const refused = await t.partner.getAccount();
    expect(refused).toMatchObject({ step: "DONE", check: { canEdit: true, canSend: true } });
    expect(refused.check.message).toMatch(/registration number/);

    await t.partner.sendForCheck(check.subject);
    expect(t.demo.getSnapshot().openChecks[0]).toMatchObject({ id: "partner-5", state: "SUBMITTED" });
    t.passTime(5000);
    expect((await t.partner.getAccount()).check.state.label).toBe("Being checked");
  });
});

describe("cars of a partner", () => {
  it("lets only the price of an approved car change, and bookings keep theirs", async () => {
    const t = asPartner();
    const booked = (await t.gateways.partnerWork.getBooking("booking-22")).amounts;
    const { vehicle } = await t.gateways.partnerVehicles.getVehicle("vehicle-1");
    const details = VehicleInputSchema.parse(vehicle);
    await t.gateways.partnerVehicles.updateVehicle("vehicle-1", { ...details, dailyRatePaise: 2_000_00 });
    expect((await t.gateways.fleet.getVehicle("vehicle-1")).dailyRatePaise).toBe(2_000_00);
    expect((await t.gateways.partnerWork.getBooking("booking-22")).amounts).toEqual(booked);
    expect(await errorCode(t.gateways.partnerVehicles.updateVehicle("vehicle-1", { ...details, seats: 4 }))).toBe("INVALID_STATE");
  });

  it("hides a blocked car from customers on those days only", async () => {
    const t = asPartner();
    await t.partnerCars.block("vehicle-5", { start: "2027-02-01", end: "2027-02-02" });
    const [block] = (await t.partnerCars.getCalendar("vehicle-5")).blocks;
    expect(block).toMatchObject({ start: "2027-02-01", end: "2027-02-02", label: "1 Feb 2027 – 2 Feb 2027" });
    const isFree = async (start: string, end: string) => (await t.gateways.fleet.searchVehicles({ range: { start, end } })).some((v) => v.id === "vehicle-5");
    expect(await isFree("2027-02-02T06:00:00.000Z", "2027-02-04T06:00:00.000Z")).toBe(false);
    expect(await isFree("2027-02-03T06:00:00.000Z", "2027-02-04T06:00:00.000Z")).toBe(true);
    expect(await t.gateways.fleet.getBusyTimes("vehicle-5")).toContainEqual({ start: "2027-01-31T18:30:00.000Z", end: "2027-02-02T18:30:00.000Z" });
  });

  it("never blocks days with a booking", async () => {
    const t = asPartner();
    const [booked] = (await t.gateways.partnerVehicles.getAvailability("vehicle-13")).booked;
    if (!booked) throw new Error("No booking");
    const day = (await t.partnerCars.getCalendar("vehicle-13")).booked[0]?.start ?? "";
    expect(await errorCode(t.partnerCars.block("vehicle-13", { start: day, end: day }))).toBe("DATES_UNAVAILABLE");
  });

  it("belongs to one partner only", async () => {
    const t = asPartner("user-8");
    expect(await errorCode(t.gateways.partnerVehicles.getVehicle("vehicle-1"))).toBe("NOT_FOUND");
    expect(await errorCode(t.gateways.partnerVehicles.unblockTime("block-1"))).toBe("NOT_FOUND");
    expect(await errorCode(t.gateways.partnerDrivers.getDriver("driver-1"))).toBe("NOT_FOUND");
    expect(await errorCode(t.gateways.partner.saveDocument({ subject: { type: "DRIVER", id: "driver-1" }, kind: "DRIVING_LICENCE", fileName: "a.pdf" }))).toBe("NOT_FOUND");
    expect(await t.gateways.partnerWork.listBookings()).toEqual([]);
    t.demo.changeSettings({ userId: "user-1" });
    expect(await errorCode(t.gateways.partner.getAccount())).toBe("FORBIDDEN");
    t.demo.changeSettings({ userId: null });
    expect(await errorCode(t.gateways.partnerVehicles.listVehicles())).toBe("UNAUTHENTICATED");
  });
});

describe("drivers of a partner", () => {
  it("drive only the cars of their partner", async () => {
    const t = asPartner("user-1");
    const db = DatabaseSchema.parse(JSON.parse(t.rawData() ?? "null"));
    const partnerOf = (items: { id: string; partnerId: string }[], id?: string) => items.find((i) => i.id === id)?.partnerId;
    const withDriver = db.bookings.flatMap((b) => (b.mode !== "SELF_DRIVE" && b.driverId ? [b] : []));
    expect(withDriver.length).toBeGreaterThan(5);
    for (const b of withDriver) expect(partnerOf(db.drivers, b.driverId)).toBe(partnerOf(db.vehicles, b.vehicleId));
  });

  it("don't get the start code from the website", async () => {
    const t = asPartner("user-5");
    const mine = await t.gateways.bookings.listBookings({});
    expect(mine.length).toBeGreaterThan(0);
    for (const b of mine) {
      expect(b.mode !== "SELF_DRIVE" && b.startCode).toBeUndefined();
      const { booking } = await t.gateways.bookings.getBooking(b.id);
      expect(booking.mode !== "SELF_DRIVE" && booking.startCode).toBeUndefined();
    }
  });
});

describe("earnings", () => {
  it("keep 20% of the price, never of the charges for damage", async () => {
    const t = asPartner();
    const { earnings } = await t.gateways.partnerWork.getEarnings();
    for (const e of earnings) expect(e.feePaise).toBe(Math.round(e.basePaise * 0.2));

    // Car 13 came back. The inspection finds damage of ₹2,000.
    t.demo.changeSettings({ carReturn: "DAMAGED" });
    const id = (await t.gateways.partnerWork.listBookings()).find((b) => b.state === "RETURNED")?.id ?? "";
    const before = await t.gateways.partnerWork.getBooking(id);
    expect(before.earnedAt).toBeUndefined();
    t.demo.advanceBooking(id);
    t.demo.advanceBooking(id);
    const after = await t.gateways.partnerWork.getBooking(id);
    expect(after.earnedAt).toBe(START.toISOString());
    expect(after.amounts).toEqual({ ...before.amounts, extraChargesPaise: 2_000_00, amountPaise: (before.amounts?.amountPaise ?? 0) + 2_000_00 });
  });

  it("are paid on the Monday after the week", async () => {
    const t = asPartner();
    const { payouts } = await t.gateways.partnerWork.getEarnings();
    for (const { range, payAt, state } of payouts) {
      expect(new Date(Date.parse(range.start) + 5.5 * HOUR_MS).getUTCDay()).toBe(1);
      expect(payAt).toBe(range.end);
      expect(state).toBe(Date.parse(payAt) <= START.getTime() ? "PAID" : "PLANNED");
    }
    const view = await t.partnerWork.getEarnings();
    expect(view.fee).toBe("20%");
    expect(view.payouts).toHaveLength(payouts.length);
  });
});

describe("the dashboard", () => {
  it("shows today's work and what needs attention", async () => {
    const t = asPartner();
    const view = await t.partnerWork.getDashboard();
    expect(view.cars).toEqual({ listed: 5, all: 5 });
    expect(view.drivers).toEqual({ online: 3, all: 4 });
    expect(view.needsYou[0]).toMatchObject({ tone: "danger", title: "Maruti Swift is late", about: { type: "BOOKING" } });
    expect(view.today.length).toBeGreaterThan(0);
    expect(view.today.every((b) => b.tab !== "past")).toBe(true);
  });

  it("asks a partner without cars and drivers to add them", async () => {
    const view = await asPartner("user-8").partnerWork.getDashboard();
    expect(view.needsYou.map((todo) => todo.about.type)).toEqual(["NEW_CAR", "NEW_DRIVER"]);
    // The business is with our team, so the partner can only wait.
    expect(view.waiting.map((check) => check.about.type)).toEqual(["PARTNER"]);
    expect(view).toMatchObject({ today: [], cars: { listed: 0, all: 0 } });
  });
});
