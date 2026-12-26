import type { User } from "@car-rentals/contracts";
import { GatewayError } from "@car-rentals/core";
import type { z } from "zod";
import { createDatabaseStore, createSafeStore, type Database, type DatabaseStore, type KeyValueStore } from "./database";
import { BackendError, fail } from "./errors";
import { catchUp } from "./lifecycle";

const NORMAL_DELAY_MS = 400;
const SLOW_DELAY_MS = 3000;

export type MockOptions = {
  /** Where data is saved. Default: the browser's local storage. */
  store?: KeyValueStore;
  now?: () => Date;
  wait?: (ms: number) => Promise<void>;
};

/** `user` is null when nobody is logged in. Use `requireUser` where a login is needed. */
export type RequestContext = { db: Database; user: User | null; now: Date; at: string };

export type Backend = {
  database: DatabaseStore;
  now: () => Date;
  /** One request: wait, check the input, run, check the result, save. */
  request<I, O>(input: { schema: z.ZodType<I>; value: unknown }, output: z.ZodType<O>, handle: (input: I, ctx: RequestContext) => O): Promise<O>;
};

function toFieldErrors(error: z.ZodError): Record<string, string> {
  return Object.fromEntries(error.issues.map((issue) => [issue.path.join("."), issue.message]));
}

export function createBackend({
  store = createSafeStore(() => (typeof localStorage === "undefined" ? undefined : localStorage)),
  now = () => new Date(),
  wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
}: MockOptions = {}): Backend {
  const database = createDatabaseStore(store, now);
  let requestCount = 0;

  return {
    database,
    now,
    async request(input, output, handle) {
      requestCount += 1;
      const requestId = `mock-request-${requestCount}`;
      try {
        await wait(database.read().settings.slowNetwork ? SLOW_DELAY_MS : NORMAL_DELAY_MS);

        const parsed = input.schema.safeParse(input.value);
        if (!parsed.success) {
          throw new BackendError("VALIDATION_FAILED", "The request is not valid", toFieldErrors(parsed.error));
        }

        // Read after the wait, so changes made meanwhile are not lost.
        const db = database.read();
        const before = JSON.stringify(db);
        const time = now();
        catchUp(db, time);
        const user = db.users.find((u) => u.id === db.settings.userId) ?? null;
        const result = output.parse(handle(parsed.data, { db, user, now: time, at: time.toISOString() }));
        if (JSON.stringify(db) !== before) database.write(db);
        return result;
      } catch (error) {
        const known = error instanceof BackendError ? error : new BackendError("INTERNAL_ERROR", String(error));
        throw new GatewayError({
          code: known.code,
          message: known.message,
          fieldErrors: known.fieldErrors,
          retryable: known.retryable,
          requestId,
        });
      }
    },
  };
}

export function requireUser({ user }: RequestContext): User {
  return user ?? fail("UNAUTHENTICATED", "Nobody is logged in");
}

/** Runs an action once per key. The same key again returns the first result. */
export function once(db: Database, key: string, action: string, run: () => string): string {
  if (!key) fail("VALIDATION_FAILED", "An idempotency key is required");
  const done = db.completedActions[key];
  if (done) {
    if (done.action !== action) fail("IDEMPOTENCY_MISMATCH", "This key was used for another action");
    return done.resultId;
  }
  const resultId = run();
  db.completedActions[key] = { action, resultId };
  return resultId;
}
