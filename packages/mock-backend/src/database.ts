import {
  AuditEntrySchema,
  BlockedTimeSchema,
  BookingSchema,
  CentreSchema,
  DepositSchema,
  DocumentRecordSchema,
  DriverPositionSchema,
  DriverSchema,
  IdSchema,
  NotificationPreferencesSchema,
  OfferSchema,
  PartnerSchema,
  PaymentSchema,
  QuoteSchema,
  RatesSchema,
  SupportRequestSchema,
  TripRatingSchema,
  UserSchema,
  UtcDateTimeSchema,
  VehicleSchema,
} from "@car-rentals/contracts";
import { z } from "zod";
import { seedDatabase } from "./seed";

/** Raise this when the stored shape changes. Older data is then replaced with fresh sample data. */
export const DATABASE_VERSION = 12;
export const STORAGE_KEY = "car-rentals:mock-db";

export const DemoSettingsSchema = z.object({
  /** null = nobody is logged in. */
  userId: IdSchema.nullable(),
  slowNetwork: z.boolean(),
  paymentResult: z.enum(["SUCCESS", "FAILURE", "UNCLEAR"]),
  noDriverFound: z.boolean(),
  /** AUTO: a driver says yes after a few seconds. WAIT: someone has to answer in the driver pages. */
  driversAnswer: z.enum(["AUTO", "WAIT"]),
  carTakenDuringCheckout: z.boolean(),
  /** How the next hourly trips end, compared with the booking. */
  tripEnd: z.enum(["ON_TIME", "EARLY", "LATE"]),
  /** How the next self-drive cars come back when the demo controls move them. Centre staff type the real result. */
  carReturn: z.enum(["GOOD", "LATE", "LESS_FUEL", "DAMAGED", "BADLY_DAMAGED"]),
});
export type DemoSettings = z.infer<typeof DemoSettingsSchema>;

/** Waiting for a code. `newUser` is set for a new account. A password is never saved. */
const PendingVerificationSchema = z.object({
  id: IdSchema,
  email: z.email(),
  expiresAt: UtcDateTimeSchema,
  newUser: z.object({ name: z.string(), phone: z.string(), isPartner: z.boolean() }).optional(),
});
export type PendingVerification = z.infer<typeof PendingVerificationSchema>;

/** How the demo plays one cab trip. Without it, the car drives, but only a person moves the trip to its next state. */
const TripPlaybackSchema = z.object({
  bookingId: IdSchema,
  /** The trip goes through its states by itself. */
  isAutomatic: z.boolean(),
  isPaused: z.boolean(),
  speed: z.union([z.literal(1), z.literal(5)]),
  /** Trip time already passed in the current state at `since`. */
  elapsedMs: z.number().nonnegative(),
  since: UtcDateTimeSchema,
  /** The signal is lost, and this is the last position that arrived. */
  lastPosition: DriverPositionSchema.optional(),
});
export type TripPlayback = z.infer<typeof TripPlaybackSchema>;

export const DatabaseSchema = z.object({
  version: z.literal(DATABASE_VERSION),
  /** Goes up when anything except quotes changes, so screens know when to reload. */
  revision: z.int().nonnegative(),
  /** Used for new IDs, so results are the same every time. */
  sequence: z.int().nonnegative(),
  settings: DemoSettingsSchema,
  rates: RatesSchema,
  /** Part of a price that partners don't get. 100 basis points = 1%. */
  platformFeeBps: z.int().min(0).max(10_000),
  /** Part of a partner's earnings that goes to the driver. */
  driverShareBps: z.int().min(0).max(10_000),
  users: z.array(UserSchema),
  verifications: z.array(PendingVerificationSchema),
  partners: z.array(PartnerSchema),
  drivers: z.array(DriverSchema),
  centres: z.array(CentreSchema),
  vehicles: z.array(VehicleSchema),
  blockedTimes: z.array(BlockedTimeSchema),
  documents: z.array(DocumentRecordSchema),
  quotes: z.array(QuoteSchema),
  bookings: z.array(BookingSchema),
  payments: z.array(PaymentSchema),
  deposits: z.array(DepositSchema),
  ratings: z.array(TripRatingSchema),
  offers: z.array(OfferSchema),
  supportRequests: z.array(z.object({ ...SupportRequestSchema.shape, customerId: IdSchema })),
  /** What admins did, oldest first. */
  audit: z.array(AuditEntrySchema),
  /** By customer. Missing = the first choice was never changed. */
  preferences: z.record(IdSchema, NotificationPreferencesSchema),
  readNotificationIds: z.array(IdSchema),
  /** Cab searches that go on until a set time. With a `request`, this driver can say yes or no until then. */
  driverSearches: z.array(
    z.object({ bookingId: IdSchema, endsAt: UtcDateTimeSchema, request: z.object({ driverId: IdSchema, vehicleId: IdSchema }).optional() }),
  ),
  /** Drivers who said no, didn't answer or cancelled. They aren't asked again for the same trip. */
  refusals: z.array(z.object({ bookingId: IdSchema, driverId: IdSchema })),
  tripPlaybacks: z.array(TripPlaybackSchema).default([]),
  /** Payments the demo panel left unclear. */
  unclearPaymentIds: z.array(IdSchema),
  /** Actions already done, by idempotency key. */
  completedActions: z.record(z.string(), z.object({ action: z.string(), resultId: IdSchema })),
});
export type Database = z.infer<typeof DatabaseSchema>;

export type KeyValueStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function createMemoryStore(): KeyValueStore {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
  };
}

/** Browser storage, or memory when it is missing, blocked or full. */
export function createSafeStore(getStore: () => KeyValueStore | undefined): KeyValueStore {
  const memory = createMemoryStore();
  let useMemory = false;

  function run<T>(action: (store: KeyValueStore) => T): T {
    if (!useMemory) {
      try {
        const store = getStore();
        if (store) return action(store);
      } catch {
        // Blocked or full: keep the demo working for this visit.
      }
      useMemory = true;
    }
    return action(memory);
  }

  return {
    getItem: (key) => run((s) => s.getItem(key)),
    setItem: (key, value) => run((s) => s.setItem(key, value)),
    removeItem: (key) => run((s) => s.removeItem(key)),
  };
}

function parse(raw: string | null): Database | undefined {
  if (raw === null) return undefined;
  try {
    return DatabaseSchema.safeParse(JSON.parse(raw)).data;
  } catch {
    return undefined;
  }
}

/** Everything a screen can show. New quotes don't count, or every price check would reload every screen. */
const visibleData = (db: Database) => JSON.stringify({ ...db, quotes: null, sequence: null, revision: null });

export type DatabaseStore = {
  /** Current data. Missing, old or broken data is replaced with fresh sample data. */
  read(): Database;
  write(db: Database): void;
  reset(): void;
  /** Called after every change, including changes made in other tabs. */
  subscribe(listener: () => void): () => void;
};

export function createDatabaseStore(store: KeyValueStore, now: () => Date): DatabaseStore {
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());

  function write(db: Database) {
    const saved = parse(store.getItem(STORAGE_KEY));
    const revision = saved ? saved.revision + (visibleData(saved) === visibleData(db) ? 0 : 1) : 0;
    store.setItem(STORAGE_KEY, JSON.stringify({ ...db, revision }));
    notify();
  }

  return {
    read() {
      const saved = parse(store.getItem(STORAGE_KEY));
      if (saved) return saved;
      // A copy, because callers change what they get.
      const fresh = structuredClone(seedDatabase(now()));
      store.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    },
    write,
    reset: () => write(seedDatabase(now())),
    subscribe(listener) {
      const onStorage = (event: StorageEvent) => {
        if (event.key === STORAGE_KEY || event.key === null) listener();
      };
      listeners.add(listener);
      globalThis.addEventListener?.("storage", onStorage);
      return () => {
        listeners.delete(listener);
        globalThis.removeEventListener?.("storage", onStorage);
      };
    },
  };
}
