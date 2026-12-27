import Link from "next/link";
import type { DriverTripView } from "@car-rentals/core";
import { Badge, Card } from "@car-rentals/ui";

/** The whole card opens the trip. `titleAs`: the level below the heading of the list. */
export function TripCards({ trips, titleAs: Title = "h2" }: { trips: DriverTripView[]; titleAs?: "h2" | "h3" }) {
  return (
    <ul className="flex flex-col gap-4">
      {trips.map(({ id, modeLabel, state, when, where, car, customer }) => (
        <Card key={id} as="li" interactive className="gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Title className="text-h4">
              <Link href={`/driver/trips/${id}`} className="after:absolute after:inset-0">
                {modeLabel} for {customer}
              </Link>
            </Title>
            <Badge tone={state.tone}>{state.label}</Badge>
          </div>
          <p>{where}</p>
          <p className="text-small text-muted-foreground">
            {when}
            <br />
            {car}
          </p>
        </Card>
      ))}
    </ul>
  );
}
