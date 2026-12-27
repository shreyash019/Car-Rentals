import { createServices } from "@car-rentals/core";
import { describe, expect, it } from "vitest";
import { describeCentreDeskContract } from "./centre-desk-contract";
import { errorCode } from "./gateway-contract";
import { START, setUp } from "./test-helpers";

const USERS = { ADMIN: "user-6", CENTRE_STAFF: "user-7", CUSTOMER: "user-1" };
const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
/** Starts half an hour from now. */
const SOON = "booking-31";
const FORM = { km: "24350", fuel: "8", photos: ["front.jpg"], note: "", licenceSeen: true };
const NO_DAMAGE = { damage: "NO", amount: "", description: "" } as const;

function start() {
  const t = setUp();
  let passed = 0;
  const logIn = (role: keyof typeof USERS) => t.demo.changeSettings({ userId: USERS[role] });
  logIn("CENTRE_STAFF");
  const services = createServices(t.gateways, () => new Date(START.getTime() + passed));
  return {
    ...t,
    logIn,
    services,
    desk: services.centreDesk,
    passTime(ms: number) {
      passed += ms;
      t.passTime(ms);
    },
  };
}

describe("centre desk contract", () =>
  describeCentreDeskContract(() => {
    const t = setUp();
    return { ...t, logIn: (role) => t.demo.changeSettings({ userId: USERS[role] }) };
  }));

describe("list", () => {
  it("puts late cars first, and finds a customer or a plate", async () => {
    const { desk } = start();
    const sections = await desk.list("");
    expect(sections.map((s) => [s.id, s.rows.length])).toEqual([["LATE", 1], ["INSPECT", 1], ["PICK_UP", 1], ["RETURN", 0], ["LATER", 1]]);
    expect(sections[0]?.rows[0]).toMatchObject({ customer: "Priya Sharma", page: "RETURN", when: expect.stringMatching(/^It was due on /) });
    expect(sections[1]?.rows[0]?.when).toMatch(/^Came back /);
    expect(sections[2]?.rows[0]).toMatchObject({ id: SOON, page: "HANDOVER", when: "Pick-up at 12:00 pm" });
    expect((await desk.list("swift")).map((s) => s.id)).toEqual(["LATE"]);
    expect(await desk.list("nobody")).toEqual([]);
  });
});

describe("a rental at the desk", () => {
  it("goes from the handover to the refund, and the customer sees it", async () => {
    const t = start();
    expect(await t.desk.get(SOON)).toMatchObject({ step: "PREPARE", isCarHere: true, licence: { isApproved: true } });
    expect((await t.desk.markReady(SOON)).step).toBe("HAND_OVER");
    expect((await t.desk.handOver(SOON, { ...FORM, note: "A small scratch on the left." })).step).toBe("TAKE_BACK");
    t.passTime(20 * HOUR_MS);
    expect((await t.desk.takeBack(SOON, { ...FORM, km: "24500" })).step).toBe("INSPECT");
    const preview = await t.desk.preview(SOON, NO_DAMAGE);
    expect(preview).toMatchObject({ total: 4900, totalLabel: "The customer gets back", limitNote: undefined });
    expect((await t.desk.inspect(SOON, NO_DAMAGE)).step).toBe("DONE");

    t.logIn("CUSTOMER");
    expect((await t.services.bookings.get(SOON)).deposit?.result).toMatchObject({ total: 4900 });
    t.passTime(2 * MINUTE_MS);
    const { state, carRecords } = await t.services.bookings.get(SOON);
    expect(state.label).toBe("Completed");
    expect(carRecords.map((r) => r.title)).toEqual(["At the handover", "At the return"]);
    expect(carRecords[0]?.facts).toContainEqual({ label: "Note", value: "A small scratch on the left." });
    expect(carRecords[1]?.facts).toContainEqual({ label: "Distance driven", value: "150 km" });
  });

  it("charges late days, missing fuel and damage, with the fees from the booking", async () => {
    const t = start();
    await t.desk.markReady(SOON);
    await t.desk.handOver(SOON, FORM);
    // New fees count only for new bookings.
    t.logIn("ADMIN");
    const rates = await t.services.adminSettings.getRates();
    await t.services.adminSettings.saveRates({ ...rates, lateFee: "9000", fuelFee: "9000" });
    t.logIn("CENTRE_STAFF");

    t.passTime(24.5 * HOUR_MS + 25 * HOUR_MS);
    expect((await t.desk.get(SOON)).lateNote).toMatch(/The fee is ₹500 for each day/);
    await t.desk.takeBack(SOON, { ...FORM, km: "24500", fuel: "5" });
    const damaged = { damage: "YES", amount: "1200.50", description: "Scratches on the left door." } as const;
    expect(await t.desk.preview(SOON, damaged)).toMatchObject({
      total: 1499.5,
      lines: [
        { label: "Security deposit", amount: 5000 },
        { label: "Agreed deduction", amount: -100 },
        { label: "Late return", amount: -1000, detail: "2 days × ₹500" },
        { label: "Missing fuel", amount: -1200, detail: "3 eighths of a tank × ₹400" },
        { label: "Damage", amount: -1200.5, detail: "Scratches on the left door." },
      ],
    });
    const { limitNote, total } = await t.desk.preview(SOON, { ...damaged, amount: "50000" });
    expect(total).toBe(0);
    expect(limitNote).toMatch(/costs ₹50,000, but only ₹2,700 is left/);
  });

  it("waits until an hour before the start", async () => {
    const t = start();
    t.editData((db) => {
      const booking = db.bookings.find((b) => b.id === SOON);
      if (booking) booking.range = t.range(3, 10);
    });
    expect(await t.desk.markReady(SOON)).toMatchObject({ step: "TOO_EARLY", refundNote: undefined });
    t.passTime(2 * HOUR_MS);
    expect(await t.desk.get(SOON)).toMatchObject({ step: "HAND_OVER", refundNote: expect.stringMatching(/^The customer gets ₹/) });
  });

  it("needs an approved licence", async () => {
    const t = start();
    t.editData((db) => {
      for (const d of db.documents) if (d.ownerId === "user-1") d.state = "REJECTED";
      for (const u of db.users) if (u.role === "CUSTOMER" && u.id === "user-1") u.licenceState = "REJECTED";
    });
    await t.desk.markReady(SOON);
    expect((await t.desk.get(SOON)).licence).toMatchObject({ isApproved: false, state: { tone: "danger" } });
    expect(await errorCode(t.gateways.centreDesk.handOver(SOON, { km: 1, fuelEighths: 8, photos: ["a.jpg"], licenceSeen: true }))).toBe("LICENCE_NOT_APPROVED");
    const refused = await t.desk.refuse(SOON, { reason: "The licence has expired." });
    expect(refused).toMatchObject({ step: "CANCELLED", cancelNote: "The licence has expired." });
  });

  it("can't get a car ready that another customer still has", async () => {
    const t = start();
    t.editData((db) => {
      const late = db.bookings.find((b) => b.mode === "SELF_DRIVE" && b.state === "OVERDUE");
      const soon = db.bookings.find((b) => b.id === SOON);
      if (late && soon) soon.vehicleId = late.vehicleId;
    });
    expect((await t.desk.get(SOON)).isCarHere).toBe(false);
    expect(await errorCode(t.gateways.centreDesk.markReady(SOON))).toBe("INVALID_STATE");
  });
});
