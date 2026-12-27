import type { AuditAction, AuditChange, AuditEntry, AuditSubject } from "@car-rentals/contracts";
import { VehicleTypeSchema } from "@car-rentals/contracts";
import { formatDateTime } from "./date";
import { formatPaise } from "./money";
import { VEHICLE_TYPE_LABELS } from "./state";

export type AuditEntryView = {
  id: string;
  time: string;
  /** Admin or centre staff. */
  by: string;
  /** What happened, e.g. "Blocked". */
  action: string;
  subject: string;
  about: Pick<AuditSubject, "type" | "id">;
  reason?: string;
  changes: { id: string; label: string; from: string; to: string }[];
  groups: string[];
  search: string;
};

const ACTION_LABELS: Record<AuditAction, string> = {
  CHECK_APPROVED: "Approved",
  CHECK_REJECTED: "Not approved",
  BLOCKED: "Blocked",
  UNBLOCKED: "Unblocked",
  BOOKING_CANCELLED: "Cancelled a booking",
  RATES_CHANGED: "Changed prices",
  CENTRE_CHANGED: "Changed a centre",
  OFFER_CREATED: "Created an offer",
  OFFER_ENDED: "Ended an offer",
  PROBLEM_ANSWERED: "Answered a problem",
  PROBLEM_CLOSED: "Closed a problem",
  CAR_READY: "Got a car ready",
  CAR_HANDED_OVER: "Handed over a car",
  HANDOVER_REFUSED: "Refused a handover",
  CAR_RETURNED: "Took a car back",
  CAR_INSPECTED: "Inspected a car",
};
export const AUDIT_FILTERS = [{ value: "", label: "Everything" }, ...Object.entries(ACTION_LABELS).map(([value, label]) => ({ value, label }))];

const SUBJECT_LABELS: Record<AuditSubject["type"], string> = {
  PARTNER: "Partner",
  DRIVER: "Driver",
  VEHICLE: "Car",
  CUSTOMER: "Customer",
  BOOKING: "Booking of",
  RATES: "Prices",
  CENTRE: "Centre",
  OFFER: "Offer",
  PROBLEM: "Problem of",
};

const FIELD_LABELS: Record<string, string> = {
  basePaise: "base fare",
  perKmPaise: "per km",
  perHourPaise: "per hour",
  selfDriveDepositPaise: "Deposit",
  depositDeductionBps: "Kept from the deposit",
  latePerDayPaise: "late, per day",
  fuelPerEighthPaise: "missing fuel, per eighth",
  taxBps: "Tax",
  name: "Name",
  address: "Address",
  phone: "Phone",
  opensAt: "Opens at",
  closesAt: "Closes at",
};
const GROUP_LABELS: Record<string, string> = { cab: "Cab", hourly: "Hourly", returnFees: "Self-drive" };

/** "cab.SEDAN.perKmPaise" → "Cab, Sedan, per km". */
function toFieldLabel(field: string): string {
  return field
    .split(".")
    .map((part) => {
      const type = VehicleTypeSchema.safeParse(part).data;
      return type ? VEHICLE_TYPE_LABELS[type] : (GROUP_LABELS[part] ?? FIELD_LABELS[part] ?? part);
    })
    .join(", ");
}

function toValue(field: string, value: AuditChange["to"]): string {
  if (typeof value === "string") return value;
  if (field.endsWith("Paise")) return formatPaise(value);
  return field.endsWith("Bps") ? `${value / 100}%` : String(value);
}

export function toAuditEntryView({ id, at, userName, action, subject, reason, changes }: AuditEntry): AuditEntryView {
  const title = subject.type === "RATES" ? SUBJECT_LABELS.RATES : `${SUBJECT_LABELS[subject.type]} ${subject.name}`;
  return {
    id,
    time: formatDateTime(at),
    by: userName,
    action: ACTION_LABELS[action],
    subject: title,
    about: { type: subject.type, id: subject.id },
    reason,
    changes: changes.map(({ field, from, to }) => ({ id: field, label: toFieldLabel(field), from: toValue(field, from), to: toValue(field, to) })),
    groups: [action],
    search: [title, userName, ACTION_LABELS[action], reason, subject.id].filter(Boolean).join(" "),
  };
}
