import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";
import type { TripView as Trip } from "@car-rentals/core";
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  MapView,
  PhoneIcon,
  Rating,
  Spinner,
  Timeline,
  buttonVariants,
} from "@car-rentals/ui";

type TripViewProps = {
  trip: Trip;
  map: Pick<ComponentProps<typeof MapView>, "markers" | "route" | "isRouteApproximate" | "car">;
  /** Without it, the map is a simple drawing. */
  mapStyleUrl?: string;
  progress: {
    /** e.g. "Arrives in about 5 min". */
    eta?: string;
    /** e.g. "3.4 km to go". */
    remaining?: string;
    /** e.g. "Last seen 25 seconds ago". */
    lastSeen?: string;
    /** Nobody knows where the car is right now. */
    isLost: boolean;
  };
  nextLink?: { href: string; label: string };
  /** Buttons for an hourly trip, when that is possible. */
  extend?: ReactNode;
  cancel?: ReactNode;
  /** Only in the demo. */
  demoControls?: ReactNode;
};

/** The map comes first, so it is at the top on a phone. */
export function TripView({ trip, map, mapStyleUrl, progress, nextLink, extend, cancel, demoControls }: TripViewProps) {
  return (
    <div className="grid items-start gap-gutter lg:grid-cols-5">
      <div className="flex min-w-0 flex-col gap-gutter lg:sticky lg:top-24 lg:col-span-3">
        <MapView {...map} label={trip.mapLabel} styleUrl={mapStyleUrl} classNames={{ map: "aspect-square sm:aspect-video lg:aspect-4/3" }} />
        {demoControls}
      </div>

      <div className="flex min-w-0 flex-col gap-gutter lg:col-span-2">
        <Card>
          <div role="status" className="flex flex-col items-start gap-2">
            <Badge tone={trip.state.tone}>{trip.state.label}</Badge>
            <h2 className="flex items-center gap-3 text-h3">
              {trip.isSearching && <Spinner aria-hidden="true" />}
              {trip.title}
            </h2>
            <p className="text-muted-foreground">{trip.message}</p>
          </div>
          <TripProgress {...progress} />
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
          {extend}
          {cancel}
        </Card>

        {trip.driver && (
          <Card as="section" aria-label="Driver and car">
            <div className="flex items-center gap-4">
              <Avatar name={trip.driver.name} />
              <div className="min-w-0 flex-1">
                <h3 className="text-h4">{trip.driver.name}</h3>
                {trip.driver.rating > 0 ? <Rating value={trip.driver.rating} size="sm" /> : <Badge>New</Badge>}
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

/** The numbers change all the time, so only a lost signal is announced. */
function TripProgress({ eta, remaining, lastSeen, isLost }: TripViewProps["progress"]) {
  return (
    <div>
      {eta && <p className="text-h4">{eta}</p>}
      {remaining && <p className="text-muted-foreground">{remaining}</p>}
      <div role="status">{isLost && <p className="font-medium">We can&apos;t see the car right now. Your trip goes on as normal.</p>}</div>
      {lastSeen && <p className="text-muted-foreground">{lastSeen}</p>}
    </div>
  );
}

export function NothingToFollowView({ detailsHref }: { detailsHref: string }) {
  return (
    <EmptyState
      title="There's nothing to follow here"
      description="You drive this car yourself, so there is no driver to follow."
      action={
        <Link href={detailsHref} className={buttonVariants()}>
          See the booking
        </Link>
      }
    />
  );
}
