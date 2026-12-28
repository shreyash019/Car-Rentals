import type { ReactNode } from "react";
import type { CheckoutView } from "@car-rentals/core";
import { CarIllustration } from "@car-rentals/ui";

type TripViewProps = Pick<CheckoutView, "modeLabel" | "carType"> & { facts: ReactNode };

/** What was booked: the car, and the facts about the trip. */
export function TripView({ modeLabel, carType, facts }: TripViewProps) {
  return (
    <section aria-labelledby="trip" className="flex flex-col gap-4">
      <div className="flex items-center gap-4 border-b border-border pb-4">
        {carType && <CarIllustration type={carType} className="w-28 shrink-0" />}
        <h2 id="trip" className="text-h3">
          {modeLabel}
        </h2>
      </div>
      {facts}
    </section>
  );
}
