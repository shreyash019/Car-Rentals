import type { CarRecord, SelfDriveBooking } from "@car-rentals/contracts";
import { formatDateTime } from "./date";
import type { Fact } from "./facts";

const FUEL_LABELS = ["Empty", "1/8", "1/4", "3/8", "1/2", "5/8", "3/4", "7/8", "Full"];
/** For a select, full first. */
export const FUEL_OPTIONS = FUEL_LABELS.map((label, eighths) => ({ value: String(eighths), label })).reverse();

const NUMBER = new Intl.NumberFormat("en-IN");
export const formatKm = (km: number) => `${NUMBER.format(km)} km`;

/** How the car looked at one moment. */
export type CarRecordView = { id: "handover" | "returned"; title: string; facts: Fact[] };

function toRecordView(id: CarRecordView["id"], title: string, { at, km, fuelEighths, photos, note }: CarRecord, more: Fact[] = []): CarRecordView {
  return {
    id,
    title,
    facts: [
      { label: "Time", value: formatDateTime(at) },
      { label: "Km on the car", value: formatKm(km) },
      ...more,
      { label: "Fuel or battery", value: FUEL_LABELS[fuelEighths] ?? "" },
      { label: "Photos", value: photos.join(", ") },
      ...(note ? [{ label: "Note", value: note }] : []),
    ],
  };
}

/** What the centre wrote down. Empty until the customer has the car. */
export function toCarRecords({ handover, returned }: Pick<SelfDriveBooking, "handover" | "returned">): CarRecordView[] {
  const driven = handover && returned ? [{ label: "Distance driven", value: formatKm(returned.km - handover.km) }] : [];
  return [
    ...(handover ? [toRecordView("handover", "At the handover", handover)] : []),
    ...(returned ? [toRecordView("returned", "At the return", returned, driven)] : []),
  ];
}
