import type { AdminSupportRequest, SupportRequest, SupportState, SupportTopic } from "@car-rentals/contracts";
import { formatDateTime } from "./date";
import type { StateView } from "./state";

export const SUPPORT_TOPIC_LABELS: Record<SupportTopic, string> = {
  BOOKING: "A booking",
  PAYMENT: "A payment or a refund",
  DRIVER: "A driver",
  CAR: "A car",
  ACCOUNT: "My account or licence",
  OTHER: "Something else",
};
export const SUPPORT_TOPIC_OPTIONS = Object.entries(SUPPORT_TOPIC_LABELS).map(([value, label]) => ({ value, label }));

const CUSTOMER_STATES: Record<SupportState, StateView> = {
  OPEN: { label: "Waiting for an answer", tone: "info" },
  ANSWERED: { label: "Answered", tone: "success" },
  CLOSED: { label: "Closed", tone: "neutral" },
};
const ADMIN_STATES: Record<SupportState, StateView> = { ...CUSTOMER_STATES, OPEN: { label: "Needs an answer", tone: "warning" } };

export type SupportMessageView = { id: string; author: string; text: string; time: string; isOwn: boolean };
export type SupportRequestView = {
  id: string;
  topic: string;
  state: StateView;
  bookingId?: string;
  /** Latest change. */
  time: string;
  /** What the customer wrote first. */
  problem: string;
  messages: SupportMessageView[];
  /** Messages can still be sent. */
  isOpen: boolean;
};

function toView({ id, topic, state, bookingId, messages, updatedAt }: SupportRequest, reader: "CUSTOMER" | "SUPPORT", names: Record<"CUSTOMER" | "SUPPORT", string>): SupportRequestView {
  return {
    id,
    topic: SUPPORT_TOPIC_LABELS[topic],
    state: (reader === "CUSTOMER" ? CUSTOMER_STATES : ADMIN_STATES)[state],
    bookingId,
    time: formatDateTime(updatedAt),
    problem: messages[0]?.text ?? "",
    messages: messages.map(({ from, text, at }, i) => ({ id: String(i), author: names[from], text, time: formatDateTime(at), isOwn: from === reader })),
    isOpen: state !== "CLOSED",
  };
}

export const toSupportRequestView = (request: SupportRequest) => toView(request, "CUSTOMER", { CUSTOMER: "You", SUPPORT: "Support" });

export type AdminProblemView = SupportRequestView & {
  customer: { id: string; name: string; email: string; phone: string };
  /** For the filter: "OPEN", "ANSWERED" or "CLOSED". */
  groups: string[];
  search: string;
};

export function toAdminProblemView({ request, customer }: AdminSupportRequest): AdminProblemView {
  const view = toView(request, "SUPPORT", { CUSTOMER: customer.name, SUPPORT: "Support" });
  return { ...view, customer, groups: [request.state], search: [customer.name, customer.email, view.topic, ...request.messages.map((m) => m.text)].join(" ") };
}

export const PROBLEM_FILTERS = [
  { value: "", label: "All problems" },
  { value: "OPEN", label: "Needs an answer" },
  { value: "ANSWERED", label: "Answered" },
  { value: "CLOSED", label: "Closed" },
];
