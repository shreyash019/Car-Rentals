import type { ComponentProps } from "react";
import Link from "next/link";
import type { TripView as Trip } from "@car-rentals/core";
import {
  Avatar,
  Badge,
  Card,
  ConfirmDialog,
  EmptyState,
  MapView,
  PhoneIcon,
  Rating,
  Spinner,
  Timeline,
  TriggerButton,
  buttonVariants,
} from "@car-rentals/ui";

type TripViewProps = {
  trip: Trip;
  map: Pick<ComponentProps<typeof MapView>, "markers" | "route">;
  /** e.g. "Arrives in about 5 min". */
  eta?: string;
  nextLink?: { href: string; label: string };
  onCancel: () => Promise<void>;
};

export function TripView({ trip, map, eta, nextLink, onCancel }: TripViewProps) {
  return (
    <div className="grid items-start gap-gutter lg:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-gutter">
        <Card>
          <div role="status" className="flex flex-col items-start gap-2">
            <Badge tone={trip.state.tone}>{trip.state.label}</Badge>
            <h2 className="flex items-center gap-3 text-h3">
              {trip.isSearching && <Spinner aria-hidden="true" />}
              {trip.title}
            </h2>
            <p className="text-muted-foreground">{trip.message}</p>
            {eta && <p className="font-medium">{eta}</p>}
          </div>
          {trip.startCode && (
            <div className="rounded-control bg-muted p-4 text-center">
              <p className="text-small text-muted-foreground">Start code</p>
              <p className="font-mono text-h2 tracking-widest">{trip.startCode}</p>
              <p className="text-small text-muted-foreground">Share it only when you are at the car.</p>
            </div>
          )}
          {nextLink && (
            <Link href={nextLink.href} className={buttonVariants({ size: "lg", fullWidth: true })}>
              {nextLink.label}
            </Link>
          )}
          {trip.canCancel && (
            <ConfirmDialog
              title="Cancel this trip?"
              description="We stop the trip at once. You haven't paid anything yet."
              confirmLabel="Cancel trip"
              cancelLabel="Keep trip"
              tone="danger"
              onConfirm={onCancel}
              trigger={
                <TriggerButton variant="outline" fullWidth>
                  Cancel trip
                </TriggerButton>
              }
            />
          )}
        </Card>

        {trip.driver && (
          <Card as="section" aria-label="Driver and car">
            <div className="flex items-center gap-4">
              <Avatar name={trip.driver.name} />
              <div className="min-w-0 flex-1">
                <h3 className="text-h4">{trip.driver.name}</h3>
                <Rating value={trip.driver.rating} size="sm" />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
              <p>
                {trip.driver.car} <span className="font-mono font-semibold">{trip.driver.plate}</span>
              </p>
              <p className="flex items-center gap-2 text-small">
                <PhoneIcon />
                <span className="sr-only">Phone: </span>
                {trip.driver.phone}
              </p>
            </div>
          </Card>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-gutter">
        <MapView {...map} label={`Trip from ${trip.from} to ${trip.to}`} />
        <Card as="section" aria-labelledby="trip-history">
          <h3 id="trip-history" className="text-h4">
            What has happened
          </h3>
          <Timeline
            items={trip.timeline.map(({ isCurrent, ...entry }) => ({ ...entry, status: isCurrent && trip.isOpen ? "current" : "complete" }))}
          />
        </Card>
      </div>
    </div>
  );
}

export function NotACabView({ detailsHref }: { detailsHref: string }) {
  return (
    <EmptyState
      title="There's nothing to follow here"
      description="Only cab trips can be followed on a map."
      action={
        <Link href={detailsHref} className={buttonVariants()}>
          See the booking
        </Link>
      }
    />
  );
}
