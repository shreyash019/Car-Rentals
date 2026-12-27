import type { DocumentRecord } from "@car-rentals/contracts";
import type { Database } from "./database";
import { fail } from "./errors";
import { nextId } from "./lifecycle";
import { moveDocument } from "./transitions";

/** Time until someone starts to look at a new licence. */
const REVIEW_STARTS_MS = 5000;
const SAMPLE_REASON = "We can't read the expiry date. Please upload a clear photo.";

export const findLicence = (db: Database, userId: string) =>
  db.documents.find((d) => d.ownerType === "CUSTOMER" && d.ownerId === userId && d.kind === "DRIVING_LICENCE");

/** Saves a licence, and its state in the account, where booking checks it. */
function saveLicence(db: Database, licence: DocumentRecord): DocumentRecord {
  db.documents = [...db.documents.filter((d) => d.id !== licence.id), licence];
  db.users = db.users.map((u) => (u.role === "CUSTOMER" && u.id === licence.ownerId ? { ...u, licenceState: licence.state } : u));
  return licence;
}

/** Sends a first licence, or a new one after a rejection. */
export function submitLicence(db: Database, userId: string, fileName: string, at: string): DocumentRecord {
  const draft: DocumentRecord = findLicence(db, userId) ?? {
    id: nextId(db, "document"),
    ownerType: "CUSTOMER",
    ownerId: userId,
    kind: "DRIVING_LICENCE",
    fileName,
    state: "DRAFT",
    updatedAt: at,
  };
  return saveLicence(db, { ...moveDocument(draft, "SUBMITTED", at), fileName, rejectionReason: undefined });
}

/** An admin decides. The demo panel uses a sample reason. */
export function reviewLicence(db: Database, userId: string, isApproved: boolean, at: string, reason = SAMPLE_REASON): DocumentRecord {
  const licence = findLicence(db, userId) ?? fail("NOT_FOUND", "This customer has no licence");
  const inReview = licence.state === "SUBMITTED" ? moveDocument(licence, "IN_REVIEW", at) : licence;
  const reviewed = moveDocument(inReview, isApproved ? "APPROVED" : "REJECTED", at);
  return saveLicence(db, { ...reviewed, rejectionReason: isApproved ? undefined : reason });
}

export function startReviews(db: Database, now: Date) {
  for (const document of db.documents) {
    const isDue = Date.parse(document.updatedAt) + REVIEW_STARTS_MS <= now.getTime();
    if (document.kind === "DRIVING_LICENCE" && document.ownerType === "CUSTOMER" && document.state === "SUBMITTED" && isDue) {
      saveLicence(db, moveDocument(document, "IN_REVIEW", now.toISOString()));
    }
  }
}
