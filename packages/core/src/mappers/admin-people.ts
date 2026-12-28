import type { AdminCheck, AdminCustomer, AdminDriver, AdminPartner, AdminVehicle, CheckState, DocumentRecord } from "@car-rentals/contracts";
import { toCarFacts } from "./cars";
import { PAPER_LABELS } from "./check";
import { toCheckProgress, type CheckProgressView } from "./check-progress";
import { formatDateTime } from "./date";
import type { Fact } from "./facts";
import { formatPaise } from "./money";
import { BLOCKED_VIEW, CHECK_STATE_VIEWS, VEHICLE_TYPE_LABELS, type StateView } from "./state";

export type AdminSubjectType = AdminCheck["type"];

/** Where more about something can be found. */
export type AdminLink = { label: string; about: { type: AdminSubjectType; id: string } | { type: "CARS" | "DRIVERS" | "BOOKINGS"; search: string } };

/** A partner, a driver, a car or a customer, with everything an admin can see and do. */
export type AdminSubjectView = {
  id: string;
  type: AdminSubjectType;
  typeLabel: string;
  name: string;
  state: StateView;
  /** Missing while it is blocked. */
  progress?: CheckProgressView;
  facts: Fact[];
  papers: { label: string; file: string; time: string }[];
  rejectionReason?: string;
  blockedReason?: string;
  /** Waits for a yes or no. */
  canDecide: boolean;
  /** Cars can't be blocked: that is done with their partner. */
  canBlock: boolean;
  links: AdminLink[];
};

/** One line of a list. */
export type AdminRow = {
  id: string;
  type: AdminSubjectType;
  name: string;
  /** Second line, e.g. a number plate or an email. */
  note: string;
  detail: string;
  state: StateView;
  /** False while nothing was sent for a check. */
  wasSent: boolean;
  groups: string[];
  search: string;
};

const TYPE_LABELS: Record<AdminSubjectType, string> = { PARTNER: "Partner", DRIVER: "Driver", VEHICLE: "Car", CUSTOMER: "Customer" };
/** Who sends the papers, in the words of the admin pages. */
const SENDERS: Record<AdminSubjectType, string> = { PARTNER: "the partner", DRIVER: "the partner or the driver", VEHICLE: "the partner", CUSTOMER: "the customer" };
const NO_NAME = "No name yet";
/** What an admin has to do is orange. */
const WAITING: StateView = { label: "Needs a check", tone: "warning" };

const isWaiting = (state: CheckState) => state === "SUBMITTED" || state === "IN_REVIEW";

const toState = (state: CheckState, blockedReason?: string): StateView => (blockedReason ? BLOCKED_VIEW : isWaiting(state) ? WAITING : CHECK_STATE_VIEWS[state]);

const toGroups = (state: CheckState, blockedReason?: string) => [isWaiting(state) ? "waiting" : state.toLowerCase(), ...(blockedReason ? ["blocked"] : [])];

const CHECK_FILTERS = [
  { value: "waiting", label: "Needs a check" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Not approved" },
  { value: "draft", label: "Not sent yet" },
];
export const PEOPLE_FILTERS = [{ value: "", label: "Everyone" }, ...CHECK_FILTERS, { value: "blocked", label: "Blocked" }];
export const CAR_FILTERS = [{ value: "", label: "All cars" }, ...CHECK_FILTERS];

const toPapers = (documents: DocumentRecord[]) => documents.map((d) => ({ label: PAPER_LABELS[d.kind], file: d.fileName, time: formatDateTime(d.updatedAt) }));

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

type Subject = Omit<AdminSubjectView, "typeLabel" | "canDecide" | "state" | "progress" | "papers"> & { checkState: CheckState; documents: DocumentRecord[] };
const toSubject = ({ checkState, documents, ...subject }: Subject): AdminSubjectView => ({
  ...subject,
  typeLabel: TYPE_LABELS[subject.type],
  state: toState(checkState, subject.blockedReason),
  progress: toCheckProgress(checkState, subject.blockedReason, { sender: SENDERS[subject.type], team: "you" }),
  papers: toPapers(documents),
  canDecide: isWaiting(checkState),
});

type Row = Omit<AdminRow, "state" | "wasSent" | "groups" | "search"> & { checkState: CheckState; blockedReason?: string; more?: string[] };
const toRow = ({ checkState, blockedReason, more = [], ...row }: Row): AdminRow => ({
  ...row,
  state: toState(checkState, blockedReason),
  wasSent: checkState !== "DRAFT",
  groups: toGroups(checkState, blockedReason),
  search: [row.name, row.note, row.detail, ...more].join(" "),
});

export const toPartnerRow = ({ partner: p, vehicleCount, driverCount }: AdminPartner): AdminRow =>
  toRow({
    id: p.id,
    type: "PARTNER",
    name: p.name || NO_NAME,
    note: p.contactName,
    detail: `${count(vehicleCount, "car")}, ${count(driverCount, "driver")}`,
    checkState: p.state,
    blockedReason: p.blockedReason,
    more: [p.email, p.phone],
  });

export const toPartnerSubject = ({ partner: p, documents, vehicleCount, driverCount }: AdminPartner): AdminSubjectView =>
  toSubject({
    id: p.id,
    type: "PARTNER",
    name: p.name || NO_NAME,
    checkState: p.state,
    documents,
    rejectionReason: p.rejectionReason,
    blockedReason: p.blockedReason,
    canBlock: true,
    facts: [
      { label: "Contact person", value: p.contactName },
      { label: "Email", value: p.email },
      { label: "Phone", value: p.phone },
      { label: "Address", value: p.address || "Not given yet" },
    ],
    links: p.name
      ? [
          { label: count(vehicleCount, "car"), about: { type: "CARS", search: p.name } },
          { label: count(driverCount, "driver"), about: { type: "DRIVERS", search: p.name } },
        ]
      : [],
  });

export const toDriverRow = ({ driver: d, partnerName }: AdminDriver): AdminRow =>
  toRow({ id: d.id, type: "DRIVER", name: d.name, note: d.phone, detail: partnerName || NO_NAME, checkState: d.state, blockedReason: d.blockedReason, more: [d.email] });

export const toDriverSubject = ({ driver: d, partnerName, documents }: AdminDriver): AdminSubjectView =>
  toSubject({
    id: d.id,
    type: "DRIVER",
    name: d.name,
    checkState: d.state,
    documents,
    rejectionReason: d.rejectionReason,
    blockedReason: d.blockedReason,
    canBlock: true,
    facts: [
      { label: "Partner", value: partnerName || NO_NAME },
      { label: "Email", value: d.email },
      { label: "Phone", value: d.phone },
      { label: "Rating", value: d.rating > 0 ? `${d.rating} of 5` : "No ratings yet" },
      { label: "Now", value: d.isOnline ? "Online" : "Offline" },
    ],
    links: [{ label: "The partner", about: { type: "PARTNER", id: d.partnerId } }],
  });

export const toVehicleRow = ({ vehicle: v, partnerName, centreName }: AdminVehicle): AdminRow =>
  toRow({ id: v.id, type: "VEHICLE", name: v.name, note: v.plate, detail: partnerName || NO_NAME, checkState: v.state, more: [centreName, VEHICLE_TYPE_LABELS[v.type]] });

export const toVehicleSubject = ({ vehicle: v, partnerName, centreName, documents }: AdminVehicle): AdminSubjectView =>
  toSubject({
    id: v.id,
    type: "VEHICLE",
    name: v.name,
    checkState: v.state,
    documents,
    rejectionReason: v.rejectionReason,
    canBlock: false,
    facts: [
      { label: "Number plate", value: v.plate },
      { label: "Partner", value: partnerName || NO_NAME },
      { label: "Centre", value: centreName },
      ...toCarFacts(v),
      { label: "Self-drive price", value: `${formatPaise(v.dailyRatePaise)} a day` },
    ],
    links: [
      { label: "The partner", about: { type: "PARTNER", id: v.partnerId } },
      { label: "Bookings of this car", about: { type: "BOOKINGS", search: v.plate } },
    ],
  });

export const toCustomerRow = ({ customer: c, bookingCount }: AdminCustomer): AdminRow =>
  toRow({ id: c.id, type: "CUSTOMER", name: c.name, note: c.email, detail: count(bookingCount, "booking"), checkState: c.licenceState, blockedReason: c.blockedReason, more: [c.phone] });

export const toCustomerSubject = ({ customer: c, bookingCount, documents }: AdminCustomer): AdminSubjectView =>
  toSubject({
    id: c.id,
    type: "CUSTOMER",
    name: c.name,
    checkState: c.licenceState,
    documents,
    rejectionReason: documents[0]?.rejectionReason,
    blockedReason: c.blockedReason,
    canBlock: true,
    facts: [
      { label: "Email", value: c.email },
      { label: "Phone", value: c.phone },
      { label: "Driving licence", value: CHECK_STATE_VIEWS[c.licenceState].label },
    ],
    links: bookingCount > 0 ? [{ label: count(bookingCount, "booking"), about: { type: "BOOKINGS", search: c.name } }] : [],
  });

export function toCheckSubject(check: AdminCheck): AdminSubjectView {
  switch (check.type) {
    case "PARTNER":
      return toPartnerSubject(check);
    case "DRIVER":
      return toDriverSubject(check);
    case "VEHICLE":
      return toVehicleSubject(check);
    case "CUSTOMER":
      return toCustomerSubject(check);
  }
}

/** Something that waits for a check. */
export type AdminCheckRow = { id: string; name: string; typeLabel: string; detail: string; sent: string; groups: string[]; search: string };

const CHECK_TYPE_LABELS: Record<AdminSubjectType, string> = { ...TYPE_LABELS, CUSTOMER: "Customer's licence" };

export function toCheckRow(check: AdminCheck): AdminCheckRow {
  const { name, papers, facts } = toCheckSubject(check);
  const typeLabel = CHECK_TYPE_LABELS[check.type];
  // For a car, the plate tells more than the name.
  const detail = facts[0]?.value ?? "";
  return { id: check.id, name, typeLabel, detail, sent: papers[0]?.time ?? "", groups: [check.type], search: [name, detail, typeLabel].join(" ") };
}

export const CHECK_TYPE_FILTERS = [
  { value: "", label: "Everything" },
  { value: "PARTNER", label: "Partners" },
  { value: "DRIVER", label: "Drivers" },
  { value: "VEHICLE", label: "Cars" },
  { value: "CUSTOMER", label: "Customers' licences" },
];
