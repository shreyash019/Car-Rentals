import type { ReactNode } from "react";
import { Badge, Card, MapView, PhoneIcon, Price, Timeline } from "@car-rentals/ui";
import { FactList } from "@car-rentals/web-kit/views";
import type { DriverTripState } from "../hooks/use-driver-trip";

type DriverTripViewProps = Omit<DriverTripState, "status"> & { step: ReactNode; cancel: ReactNode };

export function DriverTripView({ trip, map, eta, step, cancel }: DriverTripViewProps) {
  const { state, title, message, phone, customer, facts, earning, mapLabel, timeline } = trip;
  return (
    <div className="grid items-start gap-gutter xl:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-gutter">
        <Card as="section" aria-labelledby="step">
          <div role="status" className="flex flex-col items-start gap-2">
            <Badge tone={state.tone}>{state.label}</Badge>
            <h2 id="step" className="text-h3">
              {title}
            </h2>
            <p className="text-muted-foreground">{message}</p>
          </div>
          {eta && <p className="font-medium">{eta}</p>}
          {phone && (
            <p className="flex items-center gap-2">
              <PhoneIcon />
              <span className="sr-only">Phone of {customer}: </span>
              {phone}
            </p>
          )}
          {step}
          {cancel}
        </Card>
        <MapView {...map} label={mapLabel} />
      </div>
      <div className="flex min-w-0 flex-col gap-gutter">
        <Card as="section" aria-labelledby="trip">
          <h2 id="trip" className="text-h3">
            Trip details
          </h2>
          <FactList facts={facts} />
          {earning && (
            <p className="flex items-center justify-between gap-4 border-t border-border pt-4 font-medium">
              {earning.label}
              <Price amount={earning.amount} />
            </p>
          )}
        </Card>
        <Card as="section" aria-labelledby="history">
          <h2 id="history" className="text-h3">
            What has happened
          </h2>
          <Timeline items={timeline.map(({ isCurrent, ...entry }) => ({ ...entry, status: isCurrent && trip.step ? "current" : "complete" }))} />
        </Card>
      </div>
    </div>
  );
}
