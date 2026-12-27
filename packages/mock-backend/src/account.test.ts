import { bookingFilterSchema, createServices, toBookingPage } from "@car-rentals/core";
import { describe, expect, it } from "vitest";
import { errorCode } from "./gateway-contract";
import { START, setUp } from "./test-helpers";

const DAY_MS = 24 * 3_600_000;

function start(userId = "user-1") {
  const t = setUp();
  t.demo.changeSettings({ userId });
  return { ...t, services: createServices(t.gateways) };
}

describe("messages", () => {
  it("come from what happened, with only old ones already read", async () => {
    const { gateways } = start();
    const messages = await gateways.notifications.listNotifications();
    expect(messages.length).toBeGreaterThan(5);
    for (const { createdAt, isRead } of messages) expect(isRead).toBe(START.getTime() - Date.parse(createdAt) > DAY_MS);
    expect(messages.some((m) => !m.isRead)).toBe(true);
    expect(new Set(messages.map((m) => m.id)).size).toBe(messages.length);
  });

  it("are never about another customer", async () => {
    const t = start();
    const own = await t.gateways.notifications.listNotifications();
    t.demo.changeSettings({ userId: "user-2" });
    const other = await t.gateways.notifications.listNotifications();
    expect(other.filter((m) => own.some((o) => o.id === m.id))).toEqual([]);
    // Reading a message of someone else does nothing.
    const unread = own.find((m) => !m.isRead);
    if (!unread) throw new Error("No new message");
    await t.gateways.notifications.markRead({ notificationIds: [unread.id] });
    t.demo.changeSettings({ userId: "user-1" });
    expect((await t.gateways.notifications.listNotifications()).find((m) => m.id === unread.id)?.isRead).toBe(false);
  });

  it("are only for customers", async () => {
    const t = start();
    const admin = t.demo.getSnapshot().users.find((u) => u.role === "ADMIN");
    if (!admin) throw new Error("No admin");
    t.demo.changeSettings({ userId: admin.id });
    expect(await errorCode(t.gateways.notifications.listNotifications())).toBe("FORBIDDEN");
    expect(await errorCode(t.gateways.notifications.getPreferences())).toBe("FORBIDDEN");
  });

  it("tell about a refund after cancelling, in simple words", async () => {
    const t = start();
    const upcoming = (await t.services.bookings.list()).find((b) => b.state.label === "Confirmed");
    if (!upcoming) throw new Error("No confirmed booking");
    await t.services.bookings.cancel(upcoming.id);
    const about = (await t.services.notifications.list()).filter((m) => m.about.type === "BOOKING" && m.about.bookingId === upcoming.id && m.isNew);
    expect(about.map((m) => m.title)).toEqual(expect.arrayContaining(["Your booking was cancelled", expect.stringMatching(/^You get ₹[\d,]+ back$/)]));
  });

  it("tell about a rejected licence", async () => {
    const { services } = start("user-3");
    expect((await services.notifications.list()).filter((m) => m.about.type === "LICENCE")).toEqual([
      expect.objectContaining({ title: "Your driving licence wasn't approved" }),
    ]);
  });
});

describe("booking list", () => {
  it("puts every booking in exactly one group, in a useful order", async () => {
    const { services } = start();
    const all = await services.bookings.list();
    const pages = (["active", "upcoming", "past"] as const).map((tab) => {
      const first = toBookingPage(all, bookingFilterSchema.parse({ tab }));
      return Array.from({ length: first.pageCount }, (_, i) => toBookingPage(all, bookingFilterSchema.parse({ tab, page: i + 1 })).items).flat();
    });
    expect(pages.flat().map((b) => b.id).sort()).toEqual(all.map((b) => b.id).sort());
    const [active = [], upcoming = [], past = []] = pages.map((group) => group.map((b) => b.startsAt));
    expect(active).toEqual([...active].sort());
    expect(upcoming).toEqual([...upcoming].sort());
    expect(past).toEqual([...past].sort().reverse());
  });

  it("keeps a cab that isn't paid under Active, and moves it when it is", async () => {
    const t = start();
    const [quote] = await t.gateways.cab.getQuotes({ pickup: { label: "A", lat: 28.64, lng: 77.22 }, drop: { label: "B", lat: 28.57, lng: 77.32 } });
    if (!quote) throw new Error("No quote");
    const { id } = await t.gateways.cab.createBooking({ quoteId: quote.id }, "cab-1");
    for (let i = 0; i < 4; i++) t.demo.advanceBooking(id);
    const find = async () => (await t.services.bookings.list()).find((b) => b.id === id);
    expect(await find()).toMatchObject({ tab: "active", needsPayment: true, where: "A → B", state: { label: "Completed" } });
    await t.gateways.payments.pay(id, "pay-1");
    expect(await find()).toMatchObject({ tab: "past", needsPayment: false });
  });
});

describe("open payments", () => {
  it("are marked only after a trip, because the state already says it before one", async () => {
    const { services } = start();
    const waiting = (await services.bookings.list()).filter((b) => b.state.label === "Waiting for payment");
    expect(waiting.length).toBeGreaterThan(0);
    for (const booking of waiting) expect(booking).toMatchObject({ tab: "upcoming", needsPayment: false });
  });
});

describe("payments and prices", () => {
  it("show the deposit only when it was paid, and what went back", async () => {
    const { services } = start();
    const payments = await services.payments.list();
    expect(payments.some((p) => p.deposit && p.refundNote)).toBe(true);
    expect(payments.filter((p) => p.modeLabel !== "Self-drive" && p.deposit)).toEqual([]);
    expect(payments.filter((p) => p.state.label === "Failed" && p.deposit)).toEqual([]);
  });

  it("show the rates everyone pays, and the cheapest car of each type", async () => {
    const { services, gateways } = start();
    const pricing = await services.info.getPricing();
    expect(pricing.cab.find((c) => c.id === "SEDAN")).toMatchObject({ base: 60, perKm: 14 });
    expect(pricing.hourly.find((c) => c.id === "SEDAN")).toMatchObject({ perHour: 250, perKm: 12 });
    expect(pricing).toMatchObject({ deposit: "₹5,000", depositKept: "2%", tax: "0%" });
    const suvs = (await gateways.fleet.searchVehicles({ type: "SUV" })).map((v) => v.dailyRatePaise / 100);
    expect(pricing.selfDrive.find((c) => c.id === "SUV")?.perDay).toBe(Math.min(...suvs));
  });

  it("hide offers that have ended", async () => {
    const t = start();
    expect(await t.services.info.listOffers()).toHaveLength(3);
    t.passTime(31 * DAY_MS);
    expect((await t.services.info.listOffers()).map((o) => o.code)).toEqual(["SAMPLE15", "SAMPLE5"]);
  });
});
