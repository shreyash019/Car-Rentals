import type { DeskBooking, DeskBookingDetails, HandOver, InspectCar, SelfDriveBookingState, TakeBack } from "@car-rentals/contracts";
import type { CarRecordForm, InspectionForm } from "../forms/centre-desk";
import { matches } from "./admin-list";
import { toCarRecords, type CarRecordView } from "./car-record";
import { formatDateTime, formatRange, formatTime, utcToLocal } from "./date";
import { toDepositView, type DepositView } from "./deposit";
import type { Fact } from "./facts";
import { formatPaise } from "./money";
import { BOOKING_STATE_VIEWS, CHECK_STATE_VIEWS, type StateView } from "./state";

// --- List ---

type Page = "HANDOVER" | "RETURN";
export type DeskRow = {
  id: string;
  customer: string;
  car: string;
  state: StateView;
  /** e.g. "Pick-up at 10:00 am" or "Came back on 28 Dec 2026, 9:00 am". */
  when: string;
  /** Where the next step is. */
  page: Page;
  search: string;
};
type SectionId = "LATE" | "INSPECT" | "PICK_UP" | "RETURN" | "LATER";
export type DeskSection = { id: SectionId; title: string; /** The staff has to do something now. */ needsYou: boolean; empty?: string; rows: DeskRow[] };

const cityDay = (utc: string) => utcToLocal(utc).slice(0, 10);

function toSectionId({ booking, handoverFrom }: DeskBooking, now: Date): SectionId {
  const today = cityDay(now.toISOString());
  switch (booking.state) {
    case "OVERDUE":
      return "LATE";
    case "RETURNED":
      return "INSPECT";
    case "PICKED_UP":
      return cityDay(booking.range.end) <= today ? "RETURN" : "LATER";
    case "INSPECTED":
      return "LATER";
    default:
      // Just after midnight counts as today, as soon as the car can be handed over.
      return cityDay(booking.range.start) <= today || Date.parse(handoverFrom) <= now.getTime() ? "PICK_UP" : "LATER";
  }
}

const HAS_CAR: ReadonlySet<SelfDriveBookingState> = new Set(["PICKED_UP", "OVERDUE", "RETURNED", "INSPECTED", "COMPLETED"]);

function toDeskRow({ booking, customer, vehicle }: DeskBooking, now: Date): DeskRow {
  const { id, state, range } = booking;
  const hasCar = HAS_CAR.has(state);
  const time = booking.returned?.at ?? (hasCar ? range.end : range.start);
  const what = booking.returned ? "Came back" : state === "OVERDUE" ? "It was due" : hasCar ? "Return" : "Pick-up";
  const at = cityDay(time) === cityDay(now.toISOString()) ? `at ${formatTime(time)}` : `on ${formatDateTime(time)}`;
  const car = `${vehicle.name}, ${vehicle.plate}`;
  return {
    id,
    customer: customer.name,
    car,
    state: BOOKING_STATE_VIEWS[state],
    when: `${what} ${at}`,
    page: hasCar ? "RETURN" : "HANDOVER",
    search: [id, customer.name, customer.phone, car].join(" "),
  };
}

const SECTIONS: Omit<DeskSection, "rows">[] = [
  { id: "LATE", title: "Late cars", needsYou: true },
  { id: "INSPECT", title: "Waiting for an inspection", needsYou: true },
  { id: "PICK_UP", title: "Pick-ups today", needsYou: true, empty: "Nobody else collects a car today." },
  { id: "RETURN", title: "Returns today", needsYou: false, empty: "No other car comes back today." },
  { id: "LATER", title: "Later", needsYou: false },
];

/** What the centre has to do, the most urgent part first. A part without a text for "nothing" is left out when it is empty. */
export function toDeskSections(bookings: DeskBooking[], q: string, now: Date): DeskSection[] {
  const rows = bookings.map((b) => ({ section: toSectionId(b, now), row: toDeskRow(b, now) })).filter(({ row }) => matches(row.search, q));
  return SECTIONS.map((section) => ({ ...section, rows: rows.filter((r) => r.section === section.id).map((r) => r.row) })).filter(
    ({ rows: found, empty }) => found.length > 0 || (empty !== undefined && q === ""),
  );
}

// --- One booking ---

/**
 * What staff can do now. PREPARE: get the car ready. TOO_EARLY: wait for the customer. HAND_OVER, TAKE_BACK, INSPECT: fill in a form.
 * DONE: the car was checked. CANCELLED, MISSED: the customer never got the car.
 */
export type DeskStep = "PREPARE" | "TOO_EARLY" | "HAND_OVER" | "TAKE_BACK" | "INSPECT" | "DONE" | "CANCELLED" | "MISSED";

export type DeskBookingView = {
  id: string;
  step: DeskStep;
  state: StateView;
  customer: string;
  facts: Fact[];
  licence: { isApproved: boolean; state: StateView; file: string };
  /** e.g. "27 Dec 2026, 9:30 am". */
  handoverFrom: string;
  isCarHere: boolean;
  /** What refusing does with the money. Missing when it can't be refused now. */
  refundNote?: string;
  /** Written by the person who cancelled it. */
  cancelNote?: string;
  /** Set when the car is late. */
  lateNote?: string;
  records: CarRecordView[];
  /** The km at the return can't be lower. */
  handoverKm: number;
  deposit: DepositView;
};

const BEFORE: ReadonlySet<SelfDriveBookingState> = new Set(["CONFIRMED", "READY_FOR_PICKUP"]);

function toStep(state: SelfDriveBookingState, isOpen: boolean): DeskStep {
  switch (state) {
    case "CONFIRMED":
      return "PREPARE";
    case "READY_FOR_PICKUP":
      return isOpen ? "HAND_OVER" : "TOO_EARLY";
    case "PICKED_UP":
    case "OVERDUE":
      return "TAKE_BACK";
    case "RETURNED":
      return "INSPECT";
    case "NO_SHOW":
      return "MISSED";
    case "INSPECTED":
    case "COMPLETED":
      return "DONE";
    default:
      return "CANCELLED";
  }
}

const forStaff = (deposit: DepositView): DepositView => ({ ...deposit, result: deposit.result && { ...deposit.result, totalLabel: "The customer gets back" } });

export function toDeskBookingView(details: DeskBookingDetails, now: Date): DeskBookingView {
  const { booking, customer, vehicle, deposit, licence, handoverFrom, isCarHere } = details;
  const isOpen = Date.parse(handoverFrom) <= now.getTime();
  return {
    id: booking.id,
    step: toStep(booking.state, isOpen),
    state: BOOKING_STATE_VIEWS[booking.state],
    customer: customer.name,
    facts: [
      { label: "Phone", value: customer.phone },
      { label: "Car", value: `${vehicle.name}, ${vehicle.plate}` },
      { label: "When", value: formatRange(booking.range) },
    ],
    licence: { isApproved: licence?.state === "APPROVED", state: CHECK_STATE_VIEWS[licence?.state ?? "DRAFT"], file: licence?.fileName ?? "No file" },
    handoverFrom: formatDateTime(handoverFrom),
    isCarHere,
    refundNote: isOpen && BEFORE.has(booking.state) ? `The customer gets ${formatPaise(booking.price.totalPaise)} back.` : undefined,
    cancelNote: booking.cancelNote,
    lateNote:
      booking.state === "OVERDUE"
        ? `It should have been back by ${formatDateTime(booking.range.end)}. The fee is ${formatPaise(booking.returnFees.latePerDayPaise)} for each day that has started. It is added by itself.`
        : undefined,
    records: toCarRecords(booking),
    handoverKm: booking.handover?.km ?? 0,
    deposit: forStaff(toDepositView(deposit, booking.state)),
  };
}

/** What an inspection does with the deposit, before it is saved. */
export type InspectionPreview = NonNullable<DepositView["result"]> & {
  /** Set when the deposit doesn't cover the whole damage. */
  limitNote?: string;
};

export function toInspectionPreview(deposit: DeskBookingDetails["deposit"], { damage }: InspectCar): InspectionPreview {
  const taken = deposit.extraCharges.find((c) => c.reason === "DAMAGE")?.amountPaise ?? 0;
  const { result } = forStaff(toDepositView(deposit, "INSPECTED"));
  if (!result) throw new Error("An inspected booking always has a result");
  const limitNote =
    damage && taken < damage.amountPaise
      ? `The damage costs ${formatPaise(damage.amountPaise)}, but only ${formatPaise(taken)} is left of the deposit. The customer never pays more than the deposit.`
      : undefined;
  return { ...result, limitNote };
}

// --- Forms ---

export const toTakeBack = ({ km, fuel, photos, note }: CarRecordForm): TakeBack => ({ km: Number(km), fuelEighths: Number(fuel), photos, note: note || undefined });
export const toHandOver = (form: CarRecordForm): HandOver => ({ ...toTakeBack(form), licenceSeen: true });
export const toInspectCar = ({ damage, amount, description }: InspectionForm): InspectCar => ({
  damage: damage === "YES" ? { amountPaise: Math.round(Number(amount) * 100), note: description } : null,
});
