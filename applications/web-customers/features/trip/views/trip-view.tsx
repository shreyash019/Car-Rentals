import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";
import type { TripView as Trip } from "@car-rentals/core";
import {
  Accordion,
  Avatar,
  Badge,
  CarIllustration,
  EmptyState,
  MapLayout,
  MapView,
  PhoneIcon,
  Rating,
  Timeline,
  buttonVariants,
} from "@car-rentals/ui";

type TripViewProps = {
  title: string;
  trip: Trip;
  map: Pick<ComponentProps<typeof MapView>, "markers" | "route" | "isRouteApproximate" | "car">;
  mapStyle: Pick<ComponentProps<typeof MapView>, "styleUrl" | "darkStyleUrl">;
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

/** Most important first: what happens now, the start code, the driver, what you can do, then what has happened. */
export function TripView({ title, trip, map, mapStyle, progress, nextLink, extend, cancel, demoControls }: TripViewProps) {
  return (
    <MapLayout
      classNames={{ map: "max-lg:h-[38dvh] max-lg:min-h-64" }}
      map={<MapView {...map} {...mapStyle} isFullSize hasNamesOnPhones label={trip.mapLabel} />}
      action={
        nextLink && (
          <Link href={nextLink.href} className={buttonVariants({ size: "lg", fullWidth: true })}>
            {nextLink.label}
          </Link>
        )
      }
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <h1>{title}</h1>
          <Badge tone={trip.state.tone}>{trip.state.label}</Badge>
        </div>
        <div role="status" className="flex flex-col gap-1">
          <h2 className="flex items-center gap-3">
            {/* The small car takes the place of a spinner while we look for a driver. */}
            {trip.isSearching && <CarIllustration type="SEDAN" className="fx-float w-16 shrink-0" />}
            {trip.title}
          </h2>
          <p className="text-muted-foreground">{trip.message}</p>
        </div>
        <TripProgress {...progress} />
      </div>

      {trip.startCode && (
        <div className="fx-pop-in rounded-card bg-muted p-4 text-center">
          <p className="text-small text-muted-foreground">Start code</p>
          <p className="font-mono text-h2 font-semibold tracking-widest">{trip.startCode}</p>
          <p className="text-small text-muted-foreground">Share it only when you are at the car.</p>
        </div>
      )}

      {trip.driver && (
        <section aria-label="Driver and car" className="flex items-center gap-4 border-t border-border pt-6">
          <Avatar name={trip.driver.name} size="lg" />
          <div className="min-w-0 flex-1">
            <h3>{trip.driver.name}</h3>
            {trip.driver.rating > 0 ? <Rating value={trip.driver.rating} size="sm" /> : <Badge>New</Badge>}
          </div>
          <div className="min-w-0 text-end">
            <p className="font-mono font-semibold">{trip.driver.plate}</p>
            <p className="text-small text-muted-foreground">{trip.driver.car}</p>
          </div>
        </section>
      )}

      {(trip.driver || extend || cancel) && (
        <div className="flex flex-col gap-3">
          {trip.driver && (
            <a href={`tel:${trip.driver.phone}`} className={buttonVariants({ variant: "outline", fullWidth: true })}>
              <PhoneIcon />
              Call {trip.driver.phone}
            </a>
          )}
          {extend}
          {cancel}
        </div>
      )}

      <Accordion
        items={[
          {
            id: "history",
            title: "Trip history",
            content: (
              <Timeline
                className="pt-1 text-foreground"
                items={trip.timeline.map(({ isCurrent, ...entry }) => ({ ...entry, status: isCurrent && trip.isOpen ? "current" : "complete" }))}
              />
            ),
          },
        ]}
      />
      {demoControls}
    </MapLayout>
  );
}

/** The numbers change all the time, so only a lost signal is announced. */
function TripProgress({ eta, remaining, lastSeen, isLost }: TripViewProps["progress"]) {
  return (
    <div>
      {eta && <p className="text-h3">{eta}</p>}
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
