import { createServices } from "@car-rentals/core";
import { describe, expect, it } from "vitest";
import { describeAdminContract } from "./admin-contract";
import { errorCode } from "./gateway-contract";
import { START, setUp } from "./test-helpers";

const USERS = { ADMIN: "user-6", CUSTOMER: "user-1" };
const REASON = "Please call us about your last trip.";

function start(userId: string = USERS.ADMIN) {
  const t = setUp();
  const logIn = (id: string) => t.demo.changeSettings({ userId: id });
  logIn(userId);
  return { ...t, logIn, services: createServices(t.gateways, () => START) };
}

describe("admin contract", () => describeAdminContract(() => {
  const t = setUp();
  return { ...t, logIn: (role) => t.demo.changeSettings({ userId: USERS[role] }) };
}));

describe("sample data", () => {
  it("fits together", async () => {
    const t = start();
    const { users, bookings, supportRequests, audit, drivers } = JSON.parse(t.rawData() ?? "{}");
    for (const { customerId, bookingId } of supportRequests) {
      expect(users.some((u: { id: string }) => u.id === customerId)).toBe(true);
      if (bookingId) expect(bookings.find((b: { id: string }) => b.id === bookingId).customerId).toBe(customerId);
    }
    const names = new Map([...users, ...drivers].map((x: { id: string; name: string }) => [x.id, x.name]));
    for (const { subject } of audit) if (names.has(subject.id)) expect(subject.name).toBe(names.get(subject.id));
    const entries = await t.services.adminOverview.listHistory();
    expect(entries.length).toBe(audit.length);
  });
});

describe("blocking", () => {
  it("hides the cars of a partner, and keeps what is booked", async () => {
    const t = start();
    const search = () => t.gateways.fleet.searchVehicles({});
    const own = (await search()).filter((v) => v.partnerId === "partner-1");
    expect(own.length).toBeGreaterThan(0);
    const before = await t.gateways.adminBookings.listBookings();
    await t.services.adminPeople.block({ type: "PARTNER", id: "partner-1" }, { reason: REASON });
    expect((await search()).some((v) => v.partnerId === "partner-1")).toBe(false);
    expect(await errorCode(t.gateways.fleet.getVehicle(own[0]?.id ?? ""))).toBe("NOT_FOUND");
    expect(await t.gateways.adminBookings.listBookings()).toEqual(before);

    t.logIn("user-4");
    const { needsYou, waiting, cars } = await t.services.partnerWork.getDashboard();
    expect(needsYou.find((todo) => todo.id === "partner-1")).toMatchObject({ tone: "danger", message: REASON });
    expect(waiting.some((check) => check.id === "partner-1")).toBe(false);
    expect(cars.listed).toBe(0);
    t.logIn(USERS.ADMIN);
    await t.services.adminPeople.unblock({ type: "PARTNER", id: "partner-1" });
    expect((await search()).filter((v) => v.partnerId === "partner-1")).toEqual(own);
  });

  it("takes a driver offline, who can't go online again", async () => {
    const t = start();
    const driver = JSON.parse(t.rawData() ?? "{}").users.find((u: { role: string }) => u.role === "DRIVER");
    await t.services.adminPeople.block({ type: "DRIVER", id: driver.driverId }, { reason: REASON });
    t.logIn(driver.id);
    expect(await t.services.driverTrips.getHome()).toMatchObject({ isOnline: false, blockedReason: REASON });
    expect((await t.services.driver.getAccount()).check).toMatchObject({ title: "You're blocked", message: REASON });
    expect(await errorCode(t.gateways.driver.setOnline({ isOnline: true }))).toBe("ACCOUNT_BLOCKED");
  });

  it("stops a customer from booking, but not from cancelling or asking for help", async () => {
    const t = start();
    await t.services.adminPeople.block({ type: "CUSTOMER", id: USERS.CUSTOMER }, { reason: REASON });
    t.logIn(USERS.CUSTOMER);
    expect((await t.services.session.getUser())?.blockedReason).toBe(REASON);
    const [quote] = await t.gateways.hourly.getQuotes({ pickup: { label: "Here", lat: 28.6, lng: 77.2 }, range: t.range(500, 4), expectedKm: 40 });
    if (!quote) throw new Error("No quote");
    expect(await errorCode(t.gateways.hourly.createBooking({ quoteId: quote.id }, "book"))).toBe("ACCOUNT_BLOCKED");
    const upcoming = (await t.services.bookings.list()).find((b) => b.state.label === "Confirmed");
    await t.services.bookings.cancel(upcoming?.id ?? "");
    await t.services.support.report({ topic: "ACCOUNT", text: "Why is my account blocked?" });
  });
});

describe("cancelling for a customer", () => {
  it("tells the customer why, in the booking and on the trip page", async () => {
    const t = start();
    const row = (await t.services.adminBookings.list()).find((b) => b.state.label === "Confirmed" && b.customer === "Priya Sharma" && b.mode === "HOURLY");
    if (!row) throw new Error("No booking");
    expect((await t.services.adminBookings.get(row.id)).refundNote).toMatch(/^The customer gets ₹[\d,]+ back\.$/);
    const cancelled = await t.services.adminBookings.cancel(row.id, { reason: "The car has broken down." });
    expect(cancelled).toMatchObject({ cancelNote: "The car has broken down.", refundNote: undefined, state: { label: "Cancelled" } });
    t.logIn(USERS.CUSTOMER);
    const details = await t.services.bookings.get(row.id);
    expect(details.message).toMatch(/^The car has broken down\. You get ₹[\d,]+ back\.$/);
  });

  it("gives the deposit back too", async () => {
    const t = start();
    const row = (await t.services.adminBookings.list()).find((b) => b.state.label === "Ready for pickup");
    if (!row) throw new Error("No booking");
    const { deposit, payments } = await t.services.adminBookings.cancel(row.id, { reason: "The car has broken down." });
    expect(deposit).toMatchObject({ state: { label: "Refunded" }, refunded: deposit?.amount });
    expect(payments[0]?.refunded).toBe(payments[0]?.amount);
  });
});

describe("lists", () => {
  it("find people by any word, and by their state", async () => {
    const { services } = start();
    const { toAdminPage } = await import("@car-rentals/core");
    const drivers = await services.adminPeople.listDrivers();
    const find = (q: string, show = "") => toAdminPage(drivers, { q, show, page: 1 });
    expect(find("GILL karan").items.map((d) => d.name)).toEqual(["Karan Gill"]);
    expect(find("", "blocked").items).toEqual([expect.objectContaining({ name: "Karan Gill", state: { label: "Blocked", tone: "danger" } })]);
    expect(find("", "waiting").items.every((d) => d.state.label === "Needs a check")).toBe(true);
    expect(find("nobody").total).toBe(0);
  });

  it("show what needs an admin", async () => {
    const { services } = start();
    const { checks, problems, late, running, history } = await services.adminOverview.getOverview();
    expect(checks.count).toBe((await services.adminPeople.listChecks()).length);
    expect(problems.first.map((p) => p.customer.name)).toEqual(["Aman Gupta"]);
    expect(late.count).toBe(1);
    expect(running).toBeGreaterThan(late.count);
    expect(history).toHaveLength(4);
  });
});

describe("settings", () => {
  it("turn text into paise and back", async () => {
    const { services, gateways } = start();
    const rates = await services.adminSettings.getRates();
    const saved = await services.adminSettings.saveRates({ ...rates, tax: "5.5", hourly: { ...rates.hourly, SUV: { ...rates.hourly.SUV, perKm: "17.25" } } });
    expect(saved).toMatchObject({ tax: "5.5", hourly: { SUV: { perKm: "17.25" } } });
    expect(await gateways.info.getRates()).toMatchObject({ taxBps: 550, hourly: { SUV: { perKmPaise: 1725 } } });
    expect((await services.adminOverview.listHistory())[0]?.changes).toEqual([
      { id: "hourly.SUV.perKmPaise", label: "Hourly, SUV, per km", from: "₹16", to: "₹17.25" },
      { id: "taxBps", label: "Tax", from: "0%", to: "5.5%" },
    ]);
  });

  it("let an offer work until the end of its last day in the city", async () => {
    const { services, gateways } = start();
    await services.adminSettings.createOffer({ code: "WINTER12", mode: "SELF_DRIVE", discount: "12.5", maxDiscount: "250", endsOn: "2027-01-20" }, 3);
    expect((await gateways.info.listOffers()).find((o) => o.code === "WINTER12")).toMatchObject({ discountBps: 1250, maxDiscountPaise: 250_00, endsAt: "2027-01-20T18:29:00.000Z" });
  });
});

describe("messages", () => {
  it("are sent once when the same one is tried again, and again after an answer", async () => {
    const t = start(USERS.CUSTOMER);
    const first = await t.services.support.report({ topic: "CAR", text: "The car was very dirty." });
    expect((await t.services.support.report({ topic: "CAR", text: "The car was very dirty." })).id).toBe(first.id);
    await t.services.support.reply(first, { text: "Hello?" });
    const again = await t.services.support.reply(first, { text: "Hello?" });
    expect(again.messages).toHaveLength(2);
    expect((await t.services.support.reply(again, { text: "Hello?" })).messages).toHaveLength(3);
  });
});
