import type { PartnerBookingDetailsView } from "@car-rentals/core";
import { Badge, Card, PriceBreakdown, Timeline } from "@car-rentals/ui";
import { FactList } from "@car-rentals/web-kit/views";

export function BookingDetailsView({ booking }: { booking: PartnerBookingDetailsView }) {
  const { modeLabel, state, facts, timeline, earning } = booking;
  return (
    <div className="grid items-start gap-gutter xl:grid-cols-2">
      <Card as="section" aria-labelledby="booking">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="booking" className="text-h3">
            {modeLabel}
          </h2>
          <Badge tone={state.tone}>{state.label}</Badge>
        </div>
        <FactList facts={facts} />
      </Card>
      <div className="flex flex-col gap-gutter">
        <Card as="section" aria-labelledby="earning">
          <h2 id="earning" className="text-h3">
            Your earnings
          </h2>
          {earning ? (
            <>
              <PriceBreakdown lines={earning.breakdown.lines} total={earning.breakdown.total} totalLabel={earning.label} note={earning.note} />
              {earning.driverNote && <p className="text-small">{earning.driverNote}</p>}
            </>
          ) : (
            <p className="text-muted-foreground">The customer didn&apos;t use the car, so there are no earnings.</p>
          )}
        </Card>
        <Card as="section" aria-labelledby="history">
          <h2 id="history" className="text-h3">
            What happened
          </h2>
          <Timeline items={timeline.map(({ id, title, time, isCurrent }) => ({ id, title, time, status: isCurrent ? "current" : "complete" }))} />
        </Card>
      </div>
    </div>
  );
}
