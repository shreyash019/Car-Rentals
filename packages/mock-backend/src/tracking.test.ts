import { DriverPositionSchema, type DriverPosition } from "@car-rentals/contracts";
import { createServices } from "@car-rentals/core";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createMockBackend } from "./index";
import { samplePlace } from "./places";
import { loadRoads } from "./routes";
import { SAMPLE_TRIP_KM } from "./seed";
import { START, setUp } from "./test-helpers";

// A sample cab trip of user-1: the driver is on the way to the station.
const TRIP = "booking-3";
const station = samplePlace("station");
const drop = samplePlace("tech-park");

beforeAll(loadRoads);
beforeEach(() => void vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] }));
afterEach(() => void vi.useRealTimers());

function follow() {
  const t = setUp();
  t.demo.restartTrip(TRIP);
  const positions: DriverPosition[] = [];
  const onError = vi.fn();
  const stop = t.gateways.tracking.subscribe(TRIP, (p) => void positions.push(DriverPositionSchema.parse(p)), onError);
  return {
    ...t,
    positions,
    onError,
    stop,
    last: () => positions.at(-1),
    state: async () => (await t.gateways.bookings.getBooking(TRIP)).booking.state,
    /** Both clocks go on together, four seconds at a time. */
    async drive(seconds: number) {
      await vi.advanceTimersByTimeAsync(0);
      for (let s = 0; s < seconds; s += 4) {
        t.passTime(4000);
        await vi.advanceTimersByTimeAsync(4000);
      }
    },
  };
}

describe("live positions", () => {
  it("come at once, then every four seconds, always newer and closer", async () => {
    const t = follow();
    await t.drive(20);
    expect(t.positions).toHaveLength(6);
    for (const [i, position] of t.positions.slice(1).entries()) {
      const before = t.positions[i];
      expect(position.sequence).toBeGreaterThan(before?.sequence ?? 0);
      expect(position.remainingMetres).toBeLessThan(before?.remainingMetres ?? 0);
    }
  });

  it("end when nobody listens", async () => {
    const t = follow();
    await t.drive(8);
    t.stop();
    const { length } = t.positions;
    await t.drive(20);
    expect(t.positions).toHaveLength(length);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("end after an error that won't go away", async () => {
    const t = follow();
    await t.drive(4);
    t.demo.changeSettings({ userId: "user-2" });
    await t.drive(20);
    expect(t.onError).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("a trip that the demo plays", () => {
  it("goes from the driver to the drop, and nothing is left at the end", async () => {
    const t = follow();
    t.demo.playTrip(TRIP);
    await t.drive(32);
    expect(t.last()).toMatchObject({ latitude: station.lat, longitude: station.lng, remainingMetres: 0 });
    await t.drive(4);
    expect(await t.state()).toBe("DRIVER_ARRIVED");
    await t.drive(8);
    expect(await t.state()).toBe("IN_PROGRESS");
    expect(t.last()?.remainingMetres).toBeGreaterThan((SAMPLE_TRIP_KM - 2) * 1000);
    await t.drive(118);
    expect(t.last()).toMatchObject({ latitude: drop.lat, longitude: drop.lng, remainingMetres: 0 });
    await t.drive(8);
    expect(await t.state()).toBe("COMPLETED");
    const { length } = t.positions;
    await t.drive(12);
    expect(t.positions).toHaveLength(length);
  });

  it("is at the right place after a reload, also when nobody looked meanwhile", async () => {
    const t = follow();
    t.demo.playTrip(TRIP);
    await t.drive(8);
    t.stop();
    // 34 s to the customer, 8 s waiting, then 60 of 120 s of the drive.
    t.passTime(34_000 + 8000 + 60_000 - 8000);
    const page = createMockBackend({ store: t.store, now: () => new Date(START.getTime() + 102_000), wait: async () => {} });
    const position = await new Promise<DriverPosition>((resolve, reject) => void page.gateways.tracking.subscribe(TRIP, resolve, reject));
    expect(position.sequence).toBeGreaterThan(t.last()?.sequence ?? 0);
    expect(position.remainingMetres / 1000).toBeCloseTo(SAMPLE_TRIP_KM / 2, 0);
    const { booking } = await page.gateways.bookings.getBooking(TRIP);
    expect(booking.timeline.slice(-2).map(({ state, at }) => [state, Date.parse(at) - START.getTime()])).toEqual([
      ["DRIVER_ARRIVED", 34_000],
      ["IN_PROGRESS", 42_000],
    ]);
  });

  it("can be paused and sped up, and the car never jumps", async () => {
    const t = follow();
    t.demo.playTrip(TRIP);
    await t.drive(8);
    t.demo.pauseTrip(TRIP);
    const before = t.last()?.remainingMetres ?? 0;
    await t.drive(60);
    expect(t.last()?.remainingMetres).toBe(before);
    expect(await t.state()).toBe("DRIVER_ASSIGNED");
    t.demo.setTripSpeed(TRIP, true);
    await t.drive(4);
    expect(t.last()?.remainingMetres).toBe(before);
    t.demo.playTrip(TRIP);
    await t.drive(4);
    expect(t.last()?.remainingMetres).toBeLessThan(before / 5);
    // 22 s of driving, 4 s standing and 8 s waiting take 7 s at this speed.
    await t.drive(4);
    expect(await t.state()).toBe("IN_PROGRESS");
  });

  it("loses the signal, says when the car was last seen, and finds it again further on", async () => {
    const t = follow();
    const { trips } = createServices(t.gateways, () => new Date(START.getTime() + 32_000));
    t.demo.playTrip(TRIP);
    await t.drive(8);
    t.demo.setTripSignal(TRIP, false);
    const { length } = t.positions;
    const seen = t.last();
    await t.drive(24);
    expect(t.positions).toHaveLength(length);
    expect(trips.getLastSeen({ recordedAt: seen?.recordedAt ?? "" })).toBe("Last seen 24 seconds ago");

    // A new page hears about the last known place.
    const known = await new Promise<DriverPosition>((resolve, reject) => void t.gateways.tracking.subscribe(TRIP, resolve, reject));
    expect(known).toEqual(seen);

    t.demo.setTripSignal(TRIP, true);
    await t.drive(4);
    expect(t.last()?.remainingMetres).toBeLessThan(seen?.remainingMetres ?? 0);
  });
});

describe("a trip that starts again", () => {
  it("goes back to the driver, with newer positions than before", async () => {
    const t = follow();
    await t.drive(8);
    const before = t.last();
    for (let i = 0; i < 3; i++) t.demo.advanceBooking(TRIP);
    t.demo.restartTrip(TRIP);
    await t.drive(4);
    expect(await t.state()).toBe("DRIVER_ASSIGNED");
    expect(t.last()?.sequence).toBeGreaterThan(before?.sequence ?? 0);
    expect(t.last()?.remainingMetres).toBeGreaterThan(before?.remainingMetres ?? 0);
  });

  it("is refused once a payment exists", async () => {
    const t = follow();
    for (let i = 0; i < 3; i++) t.demo.advanceBooking(TRIP);
    expect(t.demo.getSnapshot().trips.find((trip) => trip.id === TRIP)?.canRestart).toBe(true);
    await t.gateways.payments.pay(TRIP, "pay-1");
    expect(() => t.demo.restartTrip(TRIP)).toThrow();
    expect(await t.state()).toBe("COMPLETED");
  });
});
