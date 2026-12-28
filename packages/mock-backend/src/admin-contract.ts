import type { AuditAction, OfferInput } from "@car-rentals/contracts";
import { expect, it } from "vitest";
import { errorCode, type ContractSetup } from "./gateway-contract";

const REASON = "The papers can't be read. Please send new ones.";
const ADMIN = "ADMIN";
const CUSTOMER = "CUSTOMER";

/**
 * Rules for the admin gateways and for problems of customers. The HTTP gateways must pass these later too.
 * `logIn` changes the account. The sample data needs waiting checks of all four kinds, and a paid booking of the customer that
 * hasn't started.
 */
export function describeAdminContract(setUp: () => ContractSetup & { logIn: (role: "ADMIN" | "CUSTOMER") => void }) {
  const lastEntry = async ({ gateways }: ContractSetup) => (await gateways.adminAudit.listEntries())[0];
  const countEntries = async ({ gateways }: ContractSetup) => (await gateways.adminAudit.listEntries()).length;

  function start() {
    const t = setUp();
    t.logIn(ADMIN);
    return t;
  }

  it("is only for admins", async () => {
    const t = setUp();
    t.logIn(CUSTOMER);
    const { adminChecks, adminPeople, adminBookings, adminSettings, adminSupport, adminAudit, info, fleet } = t.gateways;
    const rates = await info.getRates();
    const [centre] = await fleet.listCentres();
    if (!centre) throw new Error("No sample data");
    const all = {
      listChecks: adminChecks.listChecks(),
      decide: adminChecks.decide("partner-5", { isApproved: true }),
      listPartners: adminPeople.listPartners(),
      getCustomer: adminPeople.getCustomer("user-1"),
      setBlocked: adminPeople.setBlocked({ subject: { type: "CUSTOMER", id: "user-2" }, reason: REASON }),
      listBookings: adminBookings.listBookings(),
      cancelBooking: adminBookings.cancelBooking("booking-1", { reason: REASON }, "key"),
      listPayments: adminBookings.listPayments(),
      listDeposits: adminBookings.listDeposits(),
      getEarnings: adminBookings.getEarnings(),
      saveRates: adminSettings.saveRates(rates),
      saveCentre: adminSettings.saveCentre(centre.id, { name: centre.name, address: centre.address, phone: "+915550001111", opensAt: "08:00", closesAt: "20:00" }),
      endOffer: adminSettings.endOffer("offer-1"),
      listRequests: adminSupport.listRequests(),
      listEntries: adminAudit.listEntries(),
    };
    for (const [name, call] of Object.entries(all)) expect(await errorCode(call), name).toBe("FORBIDDEN");
  });

  it("lists what waits for a check, the longest wait first", async () => {
    const { gateways } = start();
    const checks = await gateways.adminChecks.listChecks();
    expect(new Set(checks.map((c) => c.type))).toEqual(new Set(["PARTNER", "DRIVER", "VEHICLE", "CUSTOMER"]));
    const sent = checks.map((c) => Date.parse(c.sentAt ?? ""));
    expect(sent).toEqual([...sent].sort((a, b) => a - b));
    expect(await errorCode(gateways.adminChecks.getCheck("missing"))).toBe("NOT_FOUND");
  });

  it("decides every kind of check once, and writes it down", async () => {
    const t = start();
    const { adminChecks } = t.gateways;
    for (const { type, id } of await adminChecks.listChecks()) {
      const before = await countEntries(t);
      await adminChecks.decide(id, { isApproved: true });
      await adminChecks.decide(id, { isApproved: true });
      expect(await countEntries(t), type).toBe(before + 1);
      expect(await lastEntry(t)).toMatchObject({ action: "CHECK_APPROVED", subject: { type, id } });
      expect(await errorCode(adminChecks.decide(id, { isApproved: false, reason: REASON }))).toBe("INVALID_STATE");
    }
    expect(await adminChecks.listChecks()).toEqual([]);
  });

  it("needs a reason to say no, and shows it", async () => {
    const t = start();
    const { adminChecks } = t.gateways;
    for (const { type, id } of await adminChecks.listChecks()) {
      expect(await errorCode(adminChecks.decide(id, { isApproved: false, reason: "no" }))).toBe("VALIDATION_FAILED");
      const check = await adminChecks.decide(id, { isApproved: false, reason: REASON });
      const reason =
        check.type === "PARTNER" ? check.partner.rejectionReason : check.type === "DRIVER" ? check.driver.rejectionReason : check.type === "VEHICLE" ? check.vehicle.rejectionReason : check.documents[0]?.rejectionReason;
      expect(reason, type).toBe(REASON);
      expect(await lastEntry(t)).toMatchObject({ action: "CHECK_REJECTED", reason: REASON, subject: { id } });
    }
  });

  it("blocks and unblocks, and doing it twice changes nothing", async () => {
    const t = start();
    const { adminPeople } = t.gateways;
    const [partner] = await adminPeople.listPartners();
    const [driver] = await adminPeople.listDrivers();
    const [customer] = await adminPeople.listCustomers();
    if (!partner || !driver || !customer) throw new Error("No sample data");
    const people = [
      { subject: { type: "PARTNER" as const, id: partner.partner.id }, read: async () => (await adminPeople.getPartner(partner.partner.id)).partner.blockedReason },
      { subject: { type: "DRIVER" as const, id: driver.driver.id }, read: async () => (await adminPeople.getDriver(driver.driver.id)).driver.blockedReason },
      { subject: { type: "CUSTOMER" as const, id: customer.customer.id }, read: async () => (await adminPeople.getCustomer(customer.customer.id)).customer.blockedReason },
    ];
    for (const { subject, read } of people) {
      const before = await countEntries(t);
      for (const reason of [REASON, REASON]) await adminPeople.setBlocked({ subject, reason });
      expect(await read()).toBe(REASON);
      for (const reason of [null, null]) await adminPeople.setBlocked({ subject, reason });
      expect(await read()).toBeUndefined();
      expect(await countEntries(t), subject.type).toBe(before + 2);
    }
    expect(await errorCode(adminPeople.setBlocked({ subject: { type: "DRIVER", id: "missing" }, reason: REASON }))).toBe("NOT_FOUND");
  });

  it("shows every booking without its start code, and cancels one with everything paid back", async () => {
    const t = start();
    const { adminBookings } = t.gateways;
    const bookings = await adminBookings.listBookings();
    expect(JSON.stringify(bookings)).not.toContain("startCode");
    const open = bookings.find(({ booking }) => booking.state === "CONFIRMED" && booking.paymentId);
    if (!open) throw new Error("No sample data");
    const { id } = open.booking;
    expect(await errorCode(adminBookings.cancelBooking(id, { reason: "short" }, "cancel-0"))).toBe("VALIDATION_FAILED");
    const before = await countEntries(t);
    await adminBookings.cancelBooking(id, { reason: REASON }, "cancel-1");
    const { booking, payment } = await adminBookings.cancelBooking(id, { reason: REASON }, "cancel-1");
    expect(booking).toMatchObject({ state: "CANCELLED", cancelNote: REASON });
    expect(payment).toMatchObject({ state: "REFUNDED", refundedPaise: payment?.amountPaise });
    expect(await countEntries(t)).toBe(before + 1);
    expect(await errorCode(adminBookings.cancelBooking(id, { reason: REASON }, "cancel-2"))).toBe("INVALID_STATE");
  });

  it("never cancels a trip that has started", async () => {
    const { gateways } = start();
    const running = (await gateways.adminBookings.listBookings()).filter(({ booking }) => ["IN_PROGRESS", "PICKED_UP", "COMPLETED"].includes(booking.state));
    expect(running.length).toBeGreaterThan(0);
    for (const { booking } of running) expect(await errorCode(gateways.adminBookings.cancelBooking(booking.id, { reason: REASON }, `c-${booking.id}`))).toBe("INVALID_STATE");
  });

  it("uses new rates for new prices only, and writes down each change", async () => {
    const t = start();
    const { adminSettings, info, cab } = t.gateways;
    const place = (lat: number) => ({ label: "Place", lat, lng: 77.2 });
    const getPrice = async () => (await cab.getQuotes({ pickup: place(28.57), drop: place(28.64) })).find((q) => q.vehicleType === "SEDAN")?.price.totalPaise ?? 0;
    const bookingsBefore = await t.gateways.adminBookings.listBookings();
    const priceBefore = await getPrice();
    const rates = await info.getRates();
    const next = { ...rates, cab: { ...rates.cab, SEDAN: { ...rates.cab.SEDAN, basePaise: rates.cab.SEDAN.basePaise + 50_00 } } };
    expect(await adminSettings.saveRates(next)).toEqual(next);
    expect(await getPrice()).toBe(priceBefore + 50_00);
    expect((await t.gateways.adminBookings.listBookings()).map((b) => b.booking.price)).toEqual(bookingsBefore.map((b) => b.booking.price));
    expect(await lastEntry(t)).toMatchObject({
      action: "RATES_CHANGED",
      changes: [{ field: "cab.SEDAN.basePaise", from: rates.cab.SEDAN.basePaise, to: rates.cab.SEDAN.basePaise + 50_00 }],
    });
    const count = await countEntries(t);
    await adminSettings.saveRates(next);
    expect(await countEntries(t)).toBe(count);
    expect(await errorCode(adminSettings.saveRates({ ...rates, cab: { ...rates.cab, SUV: { basePaise: 0, perKmPaise: 0 } } }))).toBe("VALIDATION_FAILED");
  });

  it("changes a centre", async () => {
    const t = start();
    const [centre] = await t.gateways.fleet.listCentres();
    if (!centre) throw new Error("No sample data");
    const input = { name: "New Name", address: centre.address, phone: centre.phone.replace(/\s/g, ""), opensAt: "09:00", closesAt: "18:00" };
    await t.gateways.adminSettings.saveCentre(centre.id, input);
    expect(await t.gateways.fleet.getCentre(centre.id)).toMatchObject({ name: "New Name", opensAt: "09:00", closesAt: "18:00", place: { label: "New Name" } });
    // The same phone number, only written in another way, isn't a change.
    expect((await lastEntry(t))?.changes.map((c) => c.field)).toEqual(["name", "opensAt", "closesAt"].filter((field) => field !== "opensAt" || centre.opensAt !== "09:00"));
    expect(await errorCode(t.gateways.adminSettings.saveCentre(centre.id, { ...input, closesAt: "08:00" }))).toBe("VALIDATION_FAILED");
  });

  it("creates an offer once, and ends it", async () => {
    const t = start();
    const { adminSettings, info } = t.gateways;
    const offer: OfferInput = { code: "NEWCODE7", mode: "CAB", discountBps: 7_00, maxDiscountPaise: 100_00, endsAt: t.range(48, 1).start };
    const { id } = await adminSettings.createOffer(offer, "offer-key");
    expect((await adminSettings.createOffer(offer, "offer-key")).id).toBe(id);
    expect((await info.listOffers()).filter((o) => o.code === offer.code)).toHaveLength(1);
    expect(await errorCode(adminSettings.createOffer(offer, "offer-key-2"))).toBe("OFFER_CODE_TAKEN");
    expect(await errorCode(adminSettings.createOffer({ ...offer, code: "OLDCODE7", endsAt: t.range(-2, 1).start }, "offer-key-3"))).toBe("VALIDATION_FAILED");
    await adminSettings.endOffer(id);
    await adminSettings.endOffer(id);
    expect((await info.listOffers()).some((o) => o.id === id)).toBe(false);
    expect((await adminSettings.listOffers()).some((o) => o.id === id)).toBe(true);
    const actions: AuditAction[] = (await t.gateways.adminAudit.listEntries()).slice(0, 2).map((e) => e.action);
    expect(actions).toEqual(["OFFER_ENDED", "OFFER_CREATED"]);
  });

  it("carries a problem from the customer to an admin and back", async () => {
    const t = setUp();
    const { support, adminSupport, bookings, notifications } = t.gateways;
    t.logIn(CUSTOMER);
    const [booking] = await bookings.listBookings({});
    if (!booking) throw new Error("No sample data");
    const problem = { topic: "BOOKING" as const, bookingId: booking.id, text: "The driver never came." };
    const { id } = await support.report(problem, "report-1");
    expect((await support.report(problem, "report-1")).id).toBe(id);
    expect((await support.listRequests())[0]).toMatchObject({ id, state: "OPEN", bookingId: booking.id });
    expect(await errorCode(support.report({ ...problem, bookingId: "missing" }, "report-2"))).toBe("NOT_FOUND");
    expect(await errorCode(support.report({ ...problem, text: "short" }, "report-3"))).toBe("VALIDATION_FAILED");

    t.logIn(ADMIN);
    expect(await errorCode(support.listRequests())).toBe("FORBIDDEN");
    await adminSupport.answer(id, { text: "We are sorry." }, "answer-1");
    const { request } = await adminSupport.answer(id, { text: "We are sorry." }, "answer-1");
    expect(request).toMatchObject({ state: "ANSWERED", messages: [{ from: "CUSTOMER" }, { from: "SUPPORT", text: "We are sorry." }] });
    expect(await lastEntry(t)).toMatchObject({ action: "PROBLEM_ANSWERED", subject: { type: "PROBLEM", id } });

    t.logIn(CUSTOMER);
    expect(await notifications.listNotifications()).toContainEqual(expect.objectContaining({ type: "SUPPORT", requestId: id, isRead: false }));
    expect((await support.reply(id, { text: "Thank you, but I still need help." }, "reply-1")).state).toBe("OPEN");
    expect((await support.close(id)).state).toBe("CLOSED");
    expect((await support.close(id)).state).toBe("CLOSED");
    expect(await errorCode(support.reply(id, { text: "One more thing" }, "reply-2"))).toBe("INVALID_STATE");
    t.logIn(ADMIN);
    expect(await errorCode(adminSupport.answer(id, { text: "Too late" }, "answer-2"))).toBe("INVALID_STATE");
  });
}
