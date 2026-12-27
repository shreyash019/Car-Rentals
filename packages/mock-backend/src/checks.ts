import {
  REQUIRED_DOCUMENTS,
  type CheckState,
  type CheckSubject,
  type DocumentRecord,
  type SaveDocument,
} from "@car-rentals/contracts";
import type { Database } from "./database";
import { BackendError, fail } from "./errors";
import { nextId } from "./lifecycle";
import { moveCheck, moveDocument } from "./transitions";

// A partner, a driver or a car is checked together with its papers.

/** Time until someone starts to look at it. */
const CHECK_STARTS_MS = 5000;
const SAMPLE_REASONS: Record<CheckSubject["type"], string> = {
  PARTNER: "The registration number can't be read. Please upload a clear copy.",
  DRIVER: "The licence can't be read. Please upload a clear copy.",
  VEHICLE: "The insurance paper is for another car. Please upload the right one.",
};

type Checked = { id: string; state: CheckState; rejectionReason?: string };

const itemsOf = (db: Database, type: CheckSubject["type"]): Checked[] =>
  ({ PARTNER: db.partners, DRIVER: db.drivers, VEHICLE: db.vehicles })[type];

const findSubject = (db: Database, { type, id }: CheckSubject) =>
  itemsOf(db, type).find((item) => item.id === id) ?? fail("NOT_FOUND", `Nothing to check: ${type} ${id}`);

const belongsTo = ({ type, id }: CheckSubject) => (d: DocumentRecord) => d.ownerType === type && d.ownerId === id;

export const documentsOf = (db: Database, subject: CheckSubject) => db.documents.filter(belongsTo(subject));

/** Nothing can change while someone checks it, or after it was approved. */
export const isEditable = (state: CheckState) => state === "DRAFT" || state === "REJECTED";

function moveSubject(db: Database, subject: CheckSubject, to: CheckState, at: string, rejectionReason?: string) {
  const item = findSubject(db, subject);
  Object.assign(item, moveCheck(item, to), { rejectionReason });
  const isOwn = belongsTo(subject);
  db.documents = db.documents.map((d) => (isOwn(d) ? { ...moveDocument(d, to, at), rejectionReason: undefined } : d));
}

/** Adds a paper, or replaces the one of the same kind. */
export function saveDocument(db: Database, { subject, kind, fileName }: SaveDocument, at: string): DocumentRecord {
  if (!REQUIRED_DOCUMENTS[subject.type].includes(kind)) fail("VALIDATION_FAILED", `A ${subject.type} has no ${kind}`);
  if (!isEditable(findSubject(db, subject).state)) fail("INVALID_STATE", "The papers can't change now");
  const old = documentsOf(db, subject).find((d) => d.kind === kind);
  const document: DocumentRecord = {
    id: old?.id ?? nextId(db, "document"),
    ownerType: subject.type,
    ownerId: subject.id,
    kind,
    fileName,
    state: "DRAFT",
    updatedAt: at,
  };
  db.documents = [...db.documents.filter((d) => d.id !== document.id), document];
  return document;
}

/** Sending it again while it waits changes nothing. */
export function submitForCheck(db: Database, subject: CheckSubject, at: string) {
  const { state } = findSubject(db, subject);
  if (state === "SUBMITTED" || state === "IN_REVIEW") return;
  const kinds = documentsOf(db, subject).map((d) => d.kind);
  const missing = REQUIRED_DOCUMENTS[subject.type].filter((kind) => !kinds.includes(kind));
  if (missing.length > 0) {
    throw new BackendError("VALIDATION_FAILED", "Papers are missing", Object.fromEntries(missing.map((kind) => [kind, "Missing"])));
  }
  moveSubject(db, subject, "SUBMITTED", at);
}

/** An admin decides. The demo panel uses a sample reason. */
export function reviewCheck(db: Database, subject: CheckSubject, isApproved: boolean, at: string, reason = SAMPLE_REASONS[subject.type]) {
  if (findSubject(db, subject).state === "SUBMITTED") moveSubject(db, subject, "IN_REVIEW", at);
  moveSubject(db, subject, isApproved ? "APPROVED" : "REJECTED", at, isApproved ? undefined : reason);
}

export const isWaiting = (state: CheckState) => state === "SUBMITTED" || state === "IN_REVIEW";

export type OpenCheck = CheckSubject & { name: string; state: CheckState };

/** Everything that waits for an admin, newest first. */
export function findOpenChecks(db: Database): OpenCheck[] {
  const all: OpenCheck[] = [
    ...db.partners.map(({ id, name, state }) => ({ type: "PARTNER" as const, id, name, state })),
    ...db.drivers.map(({ id, name, state }) => ({ type: "DRIVER" as const, id, name, state })),
    ...db.vehicles.map(({ id, name, plate, state }) => ({ type: "VEHICLE" as const, id, name: `${name}, ${plate}`, state })),
  ];
  const sentAt = (check: OpenCheck) => Math.max(0, ...documentsOf(db, check).map((d) => Date.parse(d.updatedAt)));
  return all.filter(({ state }) => isWaiting(state)).sort((a, b) => sentAt(b) - sentAt(a));
}

export function startChecks(db: Database, now: Date) {
  for (const { type, id, state } of findOpenChecks(db)) {
    const isDue = documentsOf(db, { type, id }).every((d) => Date.parse(d.updatedAt) + CHECK_STARTS_MS <= now.getTime());
    if (state === "SUBMITTED" && isDue) moveSubject(db, { type, id }, "IN_REVIEW", now.toISOString());
  }
}
