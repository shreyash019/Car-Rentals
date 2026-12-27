import type { BookingDetails } from "@car-rentals/contracts";
import { toCentreView } from "./centre";
import { formatRange } from "./date";
import { toUsedTime } from "./final-bill";
import { VEHICLE_TYPE_LABELS } from "./state";

export type Fact = { label: string; value: string };

/** What was booked and what was used, ready for a list of labels and values. */
export function toFacts({ booking, driver, vehicle, centre }: BookingDetails): Fact[] {
  const car: Fact[] = vehicle
    ? [{ label: "Car", value: `${vehicle.name}, ${vehicle.plate}` }]
    : booking.mode === "SELF_DRIVE"
      ? []
      : [{ label: "Car type", value: VEHICLE_TYPE_LABELS[booking.vehicleType] }];
  const who: Fact[] = driver ? [{ label: "Driver", value: driver.name }] : [];

  switch (booking.mode) {
    case "CAB":
      return [
        { label: "From", value: booking.pickup.label },
        { label: "To", value: booking.drop.label },
        { label: "Distance", value: `${booking.distanceKm} km` },
        ...car,
        ...who,
      ];
    case "HOURLY":
      return [
        { label: "Pickup", value: booking.pickup.label },
        { label: "When", value: formatRange(booking.range) },
        ...(booking.finalBill
          ? [
              { label: "Time used", value: toUsedTime(booking.finalBill) },
              { label: "Distance driven", value: `${booking.finalBill.usedKm} km` },
            ]
          : [{ label: "Expected distance", value: `${booking.expectedKm} km` }]),
        ...car,
        ...who,
      ];
    case "SELF_DRIVE":
      return [
        { label: "When", value: formatRange(booking.range) },
        ...(centre
          ? [
              { label: "Centre", value: centre.name },
              { label: "Address", value: centre.address },
              { label: "Opening hours", value: toCentreView(centre).hours },
            ]
          : []),
        ...car,
      ];
  }
}
