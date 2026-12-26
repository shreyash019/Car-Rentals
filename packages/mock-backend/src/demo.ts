import type { BookingState, Role } from "@car-rentals/contracts";
import { isActive } from "./availability";
import type { Backend } from "./backend";
import type { DemoSettings } from "./database";
import { advanceBooking } from "./lifecycle";
import { nextBookingStates } from "./transitions";

export type DemoSnapshot = {
  /** Changes when screens should reload their data. */
  revision: number;
  settings: DemoSettings;
  users: { id: string; name: string; role: Role }[];
  /** Bookings that can still move forward, newest first. */
  openBookings: { id: string; state: BookingState; nextState: BookingState }[];
};

/** What the demo panel can do. This is not part of the real backend. */
export type DemoControls = {
  getSnapshot(): DemoSnapshot;
  subscribe(listener: () => void): () => void;
  changeSettings(change: Partial<DemoSettings>): void;
  advanceBooking(bookingId: string): void;
  reset(): void;
};

export function createDemoControls({ database, now }: Backend): DemoControls {
  let snapshot: DemoSnapshot | undefined;

  function build(): DemoSnapshot {
    const db = database.read();
    return {
      revision: db.revision,
      settings: db.settings,
      users: db.users.map(({ id, name, role }) => ({ id, name, role })),
      openBookings: db.bookings
        .flatMap((b) => {
          const nextState = nextBookingStates(b)[0];
          return nextState && (isActive(b) || b.mode === "SELF_DRIVE") ? [{ id: b.id, state: b.state, nextState }] : [];
        })
        .reverse(),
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
    reset: () => database.reset(),
  };
}
