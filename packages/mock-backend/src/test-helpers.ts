import { DatabaseSchema, STORAGE_KEY, createMemoryStore, type Database } from "./database";
import { createMockBackend } from "./index";

export const START = new Date("2027-01-10T06:00:00.000Z");
const HOUR_MS = 3_600_000;

/** A mock backend with its own memory, a clock that moves only when told to, and no delay. */
export function setUp() {
  let time = START.getTime();
  const delays: number[] = [];
  const store = createMemoryStore();
  const backend = createMockBackend({
    store,
    now: () => new Date(time),
    wait: async (ms) => void delays.push(ms),
  });
  // Most tests need a customer with an approved licence.
  backend.demo.changeSettings({ userId: "user-1" });
  return {
    ...backend,
    store,
    delays,
    rawData: () => store.getItem(STORAGE_KEY),
    /** Changes stored data directly, for things no screen can do yet. */
    editData(change: (db: Database) => void) {
      const db = DatabaseSchema.parse(JSON.parse(store.getItem(STORAGE_KEY) ?? "null"));
      change(db);
      store.setItem(STORAGE_KEY, JSON.stringify(db));
    },
    passTime: (ms: number) => void (time += ms),
    /** A range starting `start` hours from now. */
    range: (start: number, hours: number) => ({
      start: new Date(time + start * HOUR_MS).toISOString(),
      end: new Date(time + (start + hours) * HOUR_MS).toISOString(),
    }),
  };
}
