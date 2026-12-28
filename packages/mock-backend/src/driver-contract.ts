import type { Gateways } from "@car-rentals/core";
import { expect, it } from "vitest";
import { errorCode } from "./gateway-contract";

export type DriverContractSetup = {
  gateways: Gateways;
  /** Books a cab as a customer, so the logged-in driver is asked. Returns the booking. */
  sendRequest: () => string;
  /** What the customer sees. */
  startCodeOf: (bookingId: string) => string;
};

/**
 * Rules for the driver gateways. The HTTP gateways must pass these later too.
 * `setUp` must log in an approved driver who is online and has no open trip.
 */
export function describeDriverContract(setUp: () => DriverContractSetup) {
  async function accepted() {
    const t = setUp();
    const id = t.sendRequest();
    await t.gateways.driverTrips.answerRequest(id, { accept: true });
    const code = t.startCodeOf(id);
    return { ...t, id, code, wrongCode: code === "0000" ? "1111" : "0000", trips: t.gateways.driverTrips };
  }

  it("shows a request without the customer, and gives the trip to the driver who says yes", async () => {
    const { gateways, sendRequest } = setUp();
    const { driverTrips } = gateways;
    expect((await driverTrips.getHome()).request).toBeUndefined();
    const id = sendRequest();
    const { request } = await driverTrips.getHome();
    expect(request).toMatchObject({ bookingId: id });
    expect(JSON.stringify(request)).not.toMatch(/customer|startCode|totalPaise/);

    const trip = await driverTrips.answerRequest(id, { accept: true });
    expect(trip).toMatchObject({ id, state: "DRIVER_ASSIGNED", customerPhone: expect.any(String) });
    expect(trip?.customerName).not.toContain(" ");
    expect(await driverTrips.answerRequest(id, { accept: true })).toEqual(trip);
    expect(await driverTrips.getHome()).toMatchObject({ request: undefined, trips: [{ id }] });
  });

  it("closes a request after a no", async () => {
    const { gateways, sendRequest } = setUp();
    const { driverTrips } = gateways;
    const id = sendRequest();
    expect(await driverTrips.answerRequest(id, { accept: false })).toBeNull();
    expect(await driverTrips.answerRequest(id, { accept: false })).toBeNull();
    expect((await driverTrips.getHome()).request).toBeUndefined();
    expect(await errorCode(driverTrips.answerRequest(id, { accept: true }))).toBe("REQUEST_CLOSED");
    expect(await errorCode(driverTrips.getTrip(id))).toBe("NOT_FOUND");
    expect(await errorCode(driverTrips.answerRequest("missing", { accept: true }))).toBe("NOT_FOUND");
  });

  it("goes step by step, needs the right code, and never shows it", async () => {
    const { trips, gateways, id, code, wrongCode } = await accepted();
    expect(await errorCode(trips.start(id, { startCode: code }))).toBe("INVALID_STATE");
    expect(await errorCode(trips.finish(id, {}))).toBe("INVALID_STATE");
    const arrived = await trips.arrive(id);
    expect(arrived.trip.state).toBe("DRIVER_ARRIVED");
    expect(await trips.arrive(id)).toEqual(arrived);
    expect(await errorCode(trips.start(id, { startCode: wrongCode }))).toBe("INVALID_CODE");
    expect(await errorCode(trips.start(id, { startCode: "12" }))).toBe("VALIDATION_FAILED");
    expect(JSON.stringify([arrived, await trips.listTrips(), await trips.getHome(), await gateways.bookings.getBooking(id)])).not.toContain(code);

    const started = await trips.start(id, { startCode: code });
    expect(started.trip.state).toBe("IN_PROGRESS");
    expect(await trips.start(id, { startCode: code })).toEqual(started);
    expect(await errorCode(trips.cancel(id, "too-late"))).toBe("INVALID_STATE");
    const finished = await trips.finish(id, {});
    expect(finished.trip).toMatchObject({ state: "COMPLETED", customerPhone: undefined });
    expect(await trips.finish(id, {})).toEqual(finished);
  });

  it("counts a finished trip as earned", async () => {
    const { trips, id, code } = await accepted();
    const before = await trips.getEarnings();
    const { today } = await trips.getHome();
    await trips.arrive(id);
    await trips.start(id, { startCode: code });
    const { earnPaise } = await trips.finish(id, {});
    const { earnings } = await trips.getEarnings();
    expect(earnings).toHaveLength(before.earnings.length + 1);
    expect(earnings[0]).toMatchObject({ bookingId: id, amountPaise: earnPaise });
    expect((await trips.getHome()).today).toEqual({ trips: today.trips + 1, earnPaise: today.earnPaise + (earnPaise ?? 0) });
  });

  it("gives a trip away once, and it is gone for this driver", async () => {
    const { trips, id } = await accepted();
    await trips.cancel(id, "cancel-1");
    await trips.cancel(id, "cancel-1");
    expect(await errorCode(trips.getTrip(id))).toBe("NOT_FOUND");
    expect(await errorCode(trips.cancel(id, "cancel-2"))).toBe("NOT_FOUND");
  });

  it("keeps the trip when the driver goes offline, and lets a driver online only after the approval", async () => {
    const { gateways, id } = await accepted();
    expect((await gateways.driver.setOnline({ isOnline: false })).driver.isOnline).toBe(false);
    expect(await gateways.driverTrips.getHome()).toMatchObject({ driver: { isOnline: false }, trips: [{ id }] });
    expect((await gateways.driver.setOnline({ isOnline: true })).driver.isOnline).toBe(true);
    expect(await errorCode(gateways.driver.saveLicence({ fileName: "new.pdf" }))).toBe("INVALID_STATE");
  });
}
