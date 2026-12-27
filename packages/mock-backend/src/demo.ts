import type { BookingState, CheckState, CheckSubject, Role } from "@car-rentals/contracts";
import { isActive } from "./availability";
import type { Backend } from "./backend";
import { findOpenChecks, reviewCheck, type OpenCheck } from "./checks";
import type { DemoSettings } from "./database";
import { findLicence, reviewLicence } from "./licence";
import { advanceBooking, cancelByDriver, markNoShow } from "./lifecycle";
import { nextBookingStates } from "./transitions";

export type DemoSnapshot = {
  /** Changes when screens should reload their data. */
  revision: number;
  settings: DemoSettings;
  users: { id: string; name: string; role: Role }[];
  /** Bookings that can still move forward, newest first. */
  openBookings: { id: string; state: BookingState; nextState: BookingState; driverCanCancel: boolean; customerCanMiss: boolean }[];
  /** Driving licence of the current customer. */
  licence?: { state: CheckState; canReview: boolean };
  /** Partners, drivers and cars that wait for an admin, newest first. */
  openChecks: OpenCheck[];
};

/** What the demo panel can do. This is not part of the real backend. */
export type DemoControls = {
  getSnapshot(): DemoSnapshot;
  subscribe(listener: () => void): () => void;
  changeSettings(change: Partial<DemoSettings>): void;
  advanceBooking(bookingId: string): void;
  /** The driver of a cab trip cancels. The search starts again. */
  cancelByDriver(bookingId: string): void;
  /** The customer of a self-drive booking never comes to collect the car. */
  markNoShow(bookingId: string): void;
  /** An admin checks the licence of the current customer. */
  reviewLicence(isApproved: boolean): void;
  /** An admin checks a partner, a driver or a car. */
  reviewCheck(subject: CheckSubject, isApproved: boolean): void;
  reset(): void;
};

export function createDemoControls({ database, now }: Backend): DemoControls {
  let snapshot: DemoSnapshot | undefined;

  function build(): DemoSnapshot {
    const db = database.read();
    const licence = db.settings.userId === null ? undefined : findLicence(db, db.settings.userId);
    return {
      revision: db.revision,
      settings: db.settings,
      users: db.users.map(({ id, name, role }) => ({ id, name, role })),
      openBookings: db.bookings
        .flatMap((b) => {
          const nextStates = nextBookingStates(b);
          const [nextState] = nextStates;
          const driverCanCancel = nextStates.includes("SEARCHING_DRIVER") && b.state !== "REQUESTED";
          return nextState && (isActive(b) || b.mode === "SELF_DRIVE") ? [{ id: b.id, state: b.state, nextState, driverCanCancel, customerCanMiss: nextStates.includes("NO_SHOW") }] : [];
        })
        .reverse(),
      licence: licence && { state: licence.state, canReview: licence.state === "SUBMITTED" || licence.state === "IN_REVIEW" },
      openChecks: findOpenChecks(db),
    };
  }

  return {
    // React needs the same object until something changes.
    getSnapshot: () => (snapshot ??= build()),
    subscribe: (listener) =>
      database.subscribe(() => {
        snapshot = undefined;
        listener();
      }),
    changeSettings(change) {
      const db = database.read();
      database.write({ ...db, settings: { ...db.settings, ...change } });
    },
    advanceBooking(bookingId) {
      const db = database.read();
      advanceBooking(db, bookingId, now().toISOString());
      database.write(db);
    },
    cancelByDriver(bookingId) {
      const db = database.read();
      cancelByDriver(db, bookingId, now());
      database.write(db);
    },
    markNoShow(bookingId) {
      const db = database.read();
      markNoShow(db, bookingId, now().toISOString());
      database.write(db);
    },
    reviewLicence(isApproved) {
      const db = database.read();
      if (db.settings.userId === null) return;
      reviewLicence(db, db.settings.userId, isApproved, now().toISOString());
      database.write(db);
    },
    reviewCheck(subject, isApproved) {
      const db = database.read();
      reviewCheck(db, subject, isApproved, now().toISOString());
      database.write(db);
    },
    reset: () => database.reset(),
  };
}
