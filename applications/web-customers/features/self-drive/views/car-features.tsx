import type { CarView } from "@car-rentals/core";
import { FuelIcon, GearboxIcon, SeatIcon } from "@car-rentals/ui";

const ITEM = "inline-flex items-center gap-1.5";

/** Seats, gearbox and fuel in one line. */
export function CarFeatures({ seats, gearboxLabel, fuelLabel }: Pick<CarView, "seats" | "gearboxLabel" | "fuelLabel">) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-small">
      <li className={ITEM}>
        <SeatIcon className="text-muted-foreground" /> {seats} seats
      </li>
      <li className={ITEM}>
        <GearboxIcon className="text-muted-foreground" /> {gearboxLabel}
      </li>
      <li className={ITEM}>
        <FuelIcon className="text-muted-foreground" /> {fuelLabel}
      </li>
    </ul>
  );
}
