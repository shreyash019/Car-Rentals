import type { CheckState, DocumentRecord } from "@car-rentals/contracts";
import { toCheckProgress, type CheckProgressView } from "./check-progress";
import { formatDateTime } from "./date";
import { CHECK_STATE_VIEWS, type StateView } from "./state";

export type LicenceView = {
  state: StateView;
  title: string;
  message: string;
  progress?: CheckProgressView;
  /** Missing before a licence was sent. */
  file?: { name: string; time: string };
  /** A licence can be sent now. */
  canUpload: boolean;
  /** Someone still has to check it, so ask for news. */
  isBeingChecked: boolean;
  isApproved: boolean;
  /** `message` says why. It can be sent again. */
  wasRejected: boolean;
};

const WAIT = "This usually takes a few hours. You can look at cars in the meantime, and book as soon as it is approved.";

export function toLicenceView(document: DocumentRecord | null): LicenceView {
  const state: CheckState = document?.state ?? "DRAFT";
  const texts: Record<CheckState, [title: string, message: string]> = {
    DRAFT: ["Add your driving licence", "You need an approved licence before you can book a self-drive car."],
    SUBMITTED: ["We have your licence", WAIT],
    IN_REVIEW: ["We're checking your licence", WAIT],
    APPROVED: ["Your licence is approved", "You can book self-drive cars. Bring the original when you collect a car."],
    REJECTED: ["Please send your licence again", document?.rejectionReason ?? "We couldn't approve this file."],
  };
  const [title, message] = texts[state];
  return {
    state: CHECK_STATE_VIEWS[state],
    title,
    message,
    progress: toCheckProgress(state, undefined, { sender: "you", team: "our team" }),
    file: document ? { name: document.fileName, time: formatDateTime(document.updatedAt) } : undefined,
    canUpload: state === "DRAFT" || state === "REJECTED",
    isBeingChecked: state === "SUBMITTED" || state === "IN_REVIEW",
    isApproved: state === "APPROVED",
    wasRejected: state === "REJECTED",
  };
}
