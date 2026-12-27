import { expect, it } from "vitest";
import { errorCode, type ContractSetup } from "./gateway-contract";

const REASON = "The licence belongs to another person.";
const STAFF = "CENTRE_STAFF";
const RECORD = { km: 24_350, fuelEighths: 8, photos: ["front.jpg"] };
const HAND_OVER = { ...RECORD, licenceSeen: true } as const;

/**
 * Rules for the centre desk. The HTTP gateway must pass these later too.
 * `logIn` changes the account. The staff's centre needs one paid rental in each of these states: CONFIRMED (starts within an hour, and the
 * customer has an approved licence), READY_FOR_PICKUP (starts much later), OVERDUE and RETURNED. Another centre needs one too.
 */
export function describeCentreDeskContract(setUp: () => ContractSetup & { logIn: (role: "ADMIN" | "CENTRE_STAFF" | "CUSTOMER") => void }) {
  function start() {
    const t = setUp();
    t.logIn(STAFF);
    const desk = t.gateways.centreDesk;
    return {
      ...t,
      desk,
      async find(state: string): Promise<string> {
        const found = (await desk.listBookings()).find(({ booking }) => booking.state === state);
        if (!found) throw new Error(`No sample booking in ${state}`);
        return found.booking.id;
      },
      async history() {
        t.logIn("ADMIN");
        const entries = await t.gateways.adminAudit.listEntries();
        t.logIn(STAFF);
        return entries;
      },
    };
  }

  it("is only for centre staff, also not for admins", async () => {
    const t = start();
    const id = await t.find("CONFIRMED");
    for (const role of ["CUSTOMER", "ADMIN"] as const) {
      t.logIn(role);
      const all = {
        listBookings: t.desk.listBookings(),
        getBooking: t.desk.getBooking(id),
        markReady: t.desk.markReady(id),
        handOver: t.desk.handOver(id, HAND_OVER),
        refuse: t.desk.refuse(id, { reason: REASON }, "key"),
        takeBack: t.desk.takeBack(id, RECORD),
        previewInspection: t.desk.previewInspection(id, { damage: null }),
        inspect: t.desk.inspect(id, { damage: null }, "key"),
      };
      for (const [name, call] of Object.entries(all)) expect(await errorCode(call), `${role} ${name}`).toBe("FORBIDDEN");
    }
  });

  it("shows only the own centre", async () => {
    const t = start();
    const own = await t.desk.listBookings();
    expect(new Set(own.map(({ booking }) => booking.centreId)).size).toBe(1);
    const starts = own.map(({ booking }) => Date.parse(booking.range.start));
    expect(starts).toEqual([...starts].sort((a, b) => a - b));

    t.logIn("ADMIN");
    const other = (await t.gateways.bookings.listBookings({})).find((b) => b.mode === "SELF_DRIVE" && b.centreId !== own[0]?.booking.centreId);
    t.logIn(STAFF);
    expect(await errorCode(t.desk.getBooking(other?.id ?? ""))).toBe("NOT_FOUND");
    expect(await errorCode(t.desk.markReady(other?.id ?? ""))).toBe("NOT_FOUND");
  });

  it("gets a car ready, hands it over and takes it back, each once", async () => {
    const t = start();
    const id = await t.find("CONFIRMED");
    const before = (await t.history()).length;
    expect(await errorCode(t.desk.handOver(id, HAND_OVER))).toBe("INVALID_STATE");

    expect((await t.desk.markReady(id)).booking.state).toBe("READY_FOR_PICKUP");
    await t.desk.markReady(id);
    const away = await t.desk.handOver(id, HAND_OVER);
    expect(away.booking).toMatchObject({ state: "PICKED_UP", handover: RECORD });
    // Sent twice: the first record counts.
    expect((await t.desk.handOver(id, { ...HAND_OVER, km: 1 })).booking.handover?.km).toBe(RECORD.km);
    expect(await errorCode(t.desk.refuse(id, { reason: REASON }, "late"))).toBe("INVALID_STATE");

    expect(await errorCode(t.desk.takeBack(id, { ...RECORD, km: RECORD.km - 1 }))).toBe("VALIDATION_FAILED");
    expect((await t.desk.takeBack(id, RECORD)).booking).toMatchObject({ state: "RETURNED", returned: RECORD });
    expect((await t.desk.takeBack(id, { ...RECORD, km: RECORD.km + 9 })).booking.returned?.km).toBe(RECORD.km);

    const written = (await t.history()).slice(0, -before);
    expect(written.map((e) => e.action)).toEqual(["CAR_RETURNED", "CAR_HANDED_OVER", "CAR_READY"]);
    for (const { subject } of written) expect(subject).toMatchObject({ type: "BOOKING", id });
  });

  it("doesn't hand over a car long before the start", async () => {
    const t = start();
    const id = await t.find("READY_FOR_PICKUP");
    expect(await errorCode(t.desk.handOver(id, HAND_OVER))).toBe("INVALID_STATE");
    expect(await errorCode(t.desk.refuse(id, { reason: REASON }, "early"))).toBe("INVALID_STATE");
  });

  it("refuses a handover, and pays everything back", async () => {
    const t = start();
    const id = await t.find("CONFIRMED");
    const refused = await t.desk.refuse(id, { reason: REASON }, "one");
    expect(refused).toMatchObject({ booking: { state: "CANCELLED", cancelNote: REASON }, deposit: { state: expect.stringMatching(/^REFUND/) } });
    await t.desk.refuse(id, { reason: REASON }, "one");
    expect((await t.history()).filter((e) => e.action === "HANDOVER_REFUSED")).toEqual([expect.objectContaining({ reason: REASON })]);
    expect((await t.desk.listBookings()).some(({ booking }) => booking.id === id)).toBe(false);

    t.logIn("ADMIN");
    const { payment } = await t.gateways.adminBookings.getBooking(id);
    expect(payment).toMatchObject({ refundedPaise: payment?.amountPaise });
  });

  it("shows the result of an inspection first, and saves it once", async () => {
    const t = start();
    const id = await t.find("RETURNED");
    const input = { damage: { amountPaise: 700_00, note: "A scratch on the back door." } };
    const preview = await t.desk.previewInspection(id, input);
    expect((await t.desk.getBooking(id)).booking.state).toBe("RETURNED");

    const inspected = await t.desk.inspect(id, input, "one");
    expect(inspected.booking.state).toBe("INSPECTED");
    expect(inspected.deposit.extraCharges).toEqual(preview.extraCharges);
    expect(inspected.deposit.extraCharges).toContainEqual({ reason: "DAMAGE", ...input.damage });
    expect((await t.desk.inspect(id, input, "one")).deposit).toEqual(inspected.deposit);
    expect(await errorCode(t.desk.inspect(id, { damage: null }, "two"))).toBe("INVALID_STATE");
  });

  it("never takes more than the deposit", async () => {
    const t = start();
    const id = await t.find("RETURNED");
    const { deposit } = await t.desk.inspect(id, { damage: { amountPaise: 90_000_00, note: "The car can't be repaired." } }, "one");
    expect(deposit.state).toBe("FORFEITED");
    expect(deposit.deductionPaise + deposit.extraChargesPaise).toBe(deposit.amountPaise);
  });

  it("checks a late car for the late fee", async () => {
    const t = start();
    const id = await t.find("OVERDUE");
    const { booking } = await t.desk.getBooking(id);
    await t.desk.takeBack(id, { ...RECORD, km: (booking.handover?.km ?? 0) + 10, fuelEighths: (booking.handover?.fuelEighths ?? 0) - 1 });
    const { extraCharges } = await t.desk.previewInspection(id, { damage: null });
    expect(extraCharges.map((c) => [c.reason, c.unitPricePaise])).toEqual([
      ["LATE_RETURN", booking.returnFees.latePerDayPaise],
      ["MISSING_FUEL", booking.returnFees.fuelPerEighthPaise],
    ]);
  });
}
