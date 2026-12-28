import { REQUIRED_DOCUMENTS, type CheckState, type CheckSubject, type DocumentRecord } from "@car-rentals/contracts";
import { toCheckProgress, type CheckProgressView } from "./check-progress";
import { formatDateTime } from "./date";
import { BLOCKED_VIEW, CHECK_STATE_VIEWS, type StateView } from "./state";

export type PaperView = {
  kind: DocumentRecord["kind"];
  label: string;
  /** Missing before a file was added. */
  file?: { name: string; time: string };
};

/** How far the check of a business, a driver or a car is. */
export type CheckView = {
  subject: CheckSubject;
  state: StateView;
  title: string;
  message: string;
  /** Missing while it is blocked. */
  progress?: CheckProgressView;
  papers: PaperView[];
  /** Details and papers can change now. */
  canEdit: boolean;
  /** Everything is there, so it can be sent. */
  canSend: boolean;
  isBeingChecked: boolean;
  isApproved: boolean;
  /** By an admin. `title` and `message` say why. */
  isBlocked: boolean;
};

export const PAPER_LABELS: Record<DocumentRecord["kind"], string> = {
  BUSINESS_REGISTRATION: "Business registration",
  DRIVING_LICENCE: "Driving licence",
  VEHICLE_REGISTRATION: "Vehicle registration",
  INSURANCE: "Insurance",
};

type Texts = Record<CheckState, [title: string, message: string]>;
const WAIT = "This usually takes up to two working days.";

const TEXTS: Record<CheckSubject["type"], (reason: string) => Texts> = {
  PARTNER: (reason) => ({
    DRAFT: ["Finish your sign-up", "Add your business details and papers, then send them to us."],
    SUBMITTED: ["We have your papers", `${WAIT} You can add cars and drivers in the meantime.`],
    IN_REVIEW: ["We're checking your business", `${WAIT} You can add cars and drivers in the meantime.`],
    APPROVED: ["Your business is approved", "Customers can book your approved cars."],
    REJECTED: ["Please change something and send it again", reason],
  }),
  DRIVER: (reason) => ({
    DRAFT: ["Not sent yet", "Add the driving licence, then send this driver to us."],
    SUBMITTED: ["We have the papers", WAIT],
    IN_REVIEW: ["We're checking this driver", WAIT],
    APPROVED: ["This driver is approved", "They get trips with your cars while they are online."],
    REJECTED: ["Please change something and send it again", reason],
  }),
  VEHICLE: (reason) => ({
    DRAFT: ["Not sent yet", "Add both papers, then send this car to us. Customers can't see it yet."],
    SUBMITTED: ["We have the papers", `${WAIT} Customers can't see the car yet.`],
    IN_REVIEW: ["We're checking this car", `${WAIT} Customers can't see the car yet.`],
    APPROVED: ["This car is approved", "Customers can book it, as long as your business is approved too."],
    REJECTED: ["Please change something and send it again", reason],
  }),
};

const BLOCKED_TITLES: Record<CheckSubject["type"], string> = {
  PARTNER: "Your business is blocked",
  DRIVER: "This driver is blocked",
  VEHICLE: "This car is blocked",
};

/** Who sends the papers, in the words of the partner pages. */
const SENDERS: Record<CheckSubject["type"], string> = { PARTNER: "you", DRIVER: "you or the driver", VEHICLE: "you" };

type Checked = { state: CheckState; rejectionReason?: string; blockedReason?: string };

export function toCheckView(subject: CheckSubject, { state, rejectionReason, blockedReason }: Checked, documents: DocumentRecord[]): CheckView {
  const [title, message] = blockedReason ? [BLOCKED_TITLES[subject.type], blockedReason] : TEXTS[subject.type](rejectionReason ?? "We couldn't approve this.")[state];
  const papers = REQUIRED_DOCUMENTS[subject.type].map((kind): PaperView => {
    const document = documents.find((d) => d.kind === kind);
    return { kind, label: PAPER_LABELS[kind], file: document && { name: document.fileName, time: formatDateTime(document.updatedAt) } };
  });
  const canEdit = state === "DRAFT" || state === "REJECTED";
  return {
    subject,
    state: blockedReason ? BLOCKED_VIEW : CHECK_STATE_VIEWS[state],
    title,
    message,
    progress: toCheckProgress(state, blockedReason, { sender: SENDERS[subject.type], team: "our team" }),
    papers,
    canEdit,
    canSend: canEdit && papers.every((p) => p.file),
    isBeingChecked: state === "SUBMITTED" || state === "IN_REVIEW",
    isApproved: state === "APPROVED",
    isBlocked: blockedReason !== undefined,
  };
}
