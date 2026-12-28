import {
  CabBookingStateSchema,
  CheckStateSchema,
  DepositStateSchema,
  HourlyBookingStateSchema,
  SelfDriveBookingStateSchema,
} from "@car-rentals/contracts";
import { describe, expect, it } from "vitest";
import { clashes, isActive } from "./availability";
import { DatabaseSchema } from "./database";
import { catchUp } from "./lifecycle";
import { seedDatabase } from "./seed";
import { START } from "./test-helpers";
import { nextBookingStates } from "./transitions";

const db = seedDatabase(START);

describe("sample data", () => {
  it("matches the contracts and is the same every time", () => {
    expect(DatabaseSchema.parse(db)).toEqual(seedDatabase(START));
  });

  it("has the amounts asked for in section 8", () => {
    expect([db.vehicles, db.centres, db.partners, db.drivers, db.bookings].map((l) => l.length)).toEqual([20, 6, 8, 15, 57]);
  });

  it("covers every booking, deposit and check state", () => {
    const states = (mode: string) => new Set(db.bookings.filter((b) => b.mode === mode).map((b) => b.state));
    expect(states("CAB")).toEqual(new Set(CabBookingStateSchema.options));
    expect(states("HOURLY")).toEqual(new Set(HourlyBookingStateSchema.options));
    expect(states("SELF_DRIVE")).toEqual(new Set(SelfDriveBookingStateSchema.options));
    expect(new Set(db.deposits.map((d) => d.state))).toEqual(new Set(DepositStateSchema.options));
    expect(new Set(db.partners.map((p) => p.state))).toEqual(new Set(CheckStateSchema.options));
  });

  it("gives no car or driver to two bookings at once", () => {
    const active = db.bookings.filter(isActive);
    for (const [i, a] of active.entries()) {
      for (const b of active.slice(i + 1)) {
        const sameCar = a.vehicleId !== undefined && a.vehicleId === b.vehicleId;
        const sameDriver = a.mode !== "SELF_DRIVE" && b.mode !== "SELF_DRIVE" && a.driverId !== undefined && a.driverId === b.driverId;
        if (sameCar || sameDriver) expect(clashes(a.range, b.range), `${a.id} and ${b.id}`).toBe(false);
      }
    }
  });

  it("has only allowed state changes in every timeline", () => {
    for (const booking of db.bookings) {
      expect(booking.timeline.at(-1)?.state).toBe(booking.state);
      booking.timeline.slice(1).forEach(({ state }, i) => {
        const before = { ...booking, state: booking.timeline[i]?.state } as typeof booking;
        expect(nextBookingStates(before), booking.id).toContain(state);
      });
    }
  });

  it("stays as it is when nothing has to happen yet", () => {
    const copy = structuredClone(db);
    catchUp(copy, START);
    expect(copy).toEqual(db);
  });
});
