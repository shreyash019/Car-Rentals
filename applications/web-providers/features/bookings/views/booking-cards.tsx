import Link from "next/link";
import type { PartnerBookingView } from "@car-rentals/core";
import { Badge, Card } from "@car-rentals/ui";

/** The whole card opens the booking. `titleAs`: the level below the heading of the list. */
export function BookingCards({ bookings, titleAs: Title = "h2" }: { bookings: PartnerBookingView[]; titleAs?: "h2" | "h3" }) {
  return (
    <ul className="flex flex-col gap-4">
      {bookings.map(({ id, modeLabel, state, when, where, car, customer, driver }) => (
        <Card key={id} as="li" interactive className="gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Title className="text-h3">
              <Link href={`/bookings/${id}`} className="after:absolute after:inset-0">
                {modeLabel}
              </Link>
            </Title>
            <Badge tone={state.tone}>{state.label}</Badge>
          </div>
          <p className="text-small">{where}</p>
          <p className="text-small text-muted-foreground">
            {when}
            <br />
            {car}
          </p>
          <p className="text-small">
            Customer: {customer}
            {driver && ` · Driver: ${driver}`}
          </p>
        </Card>
      ))}
    </ul>
  );
}
