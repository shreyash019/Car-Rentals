import type { AuditAction, AuditChange, AuditSubject } from "@car-rentals/contracts";
import { requireUser, type RequestContext } from "./backend";
import { fail } from "./errors";
import { nextId } from "./lifecycle";

export function requireAdmin(ctx: RequestContext) {
  const user = requireUser(ctx);
  return user.role === "ADMIN" ? user : fail("FORBIDDEN", "Only admins can do this");
}

/** For the centre desk. */
export function requireStaff(ctx: RequestContext) {
  const user = requireUser(ctx);
  return user.role === "CENTRE_STAFF" ? user : fail("FORBIDDEN", "Only centre staff can do this");
}

/** Writes down what the current admin or centre staff did. It is saved in the same step as the change, or not at all. */
export function writeAudit(
  ctx: RequestContext,
  action: AuditAction,
  subject: AuditSubject,
  { reason, changes = [] }: { reason?: string; changes?: AuditChange[] } = {},
) {
  const { id, name } = requireUser(ctx);
  ctx.db.audit.push({ id: nextId(ctx.db, "audit"), at: ctx.at, userId: id, userName: name, action, subject, changes, ...(reason && { reason }) });
}

type Value = string | number | { [key: string]: Value };

/** Every value inside, by its path, e.g. "cab.SEDAN.perKmPaise". */
const flatten = (value: Value, path: string[] = []): [path: string, value: string | number][] =>
  typeof value === "object" ? Object.entries(value).flatMap(([key, part]) => flatten(part, [...path, key])) : [[path.join("."), value]];

/** Both sides must have the same fields. */
export function findChanges(before: Value, after: Value): AuditChange[] {
  const old = new Map(flatten(before));
  return flatten(after).flatMap(([field, to]) => {
    const from = old.get(field);
    return from === undefined || from === to ? [] : [{ field, from, to }];
  });
}
