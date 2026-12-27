import type { ReactNode } from "react";
import type { HourlyOffersView as HourlyOffers } from "@car-rentals/core";
import { Alert, EmptyState } from "@car-rentals/ui";

type HourlyOffersViewProps = Omit<HourlyOffers, "offers"> & { problem?: string; children: ReactNode };

export function HourlyOffersView({ pickup, when, validUntil, problem, children }: HourlyOffersViewProps) {
  return (
    <section aria-labelledby="hourly-offers" className="flex flex-col gap-4">
      <h2 id="hourly-offers">Choose a car type</h2>
      <p role="status" className="text-muted-foreground">
        From {pickup}, {when}. This is an estimate: at the end you pay the difference or get it back.
        {validUntil && ` Prices are valid until ${validUntil}.`}
      </p>
      {problem && <Alert tone="warning">{problem}</Alert>}
      {children}
    </section>
  );
}

export function NoCarFreeView() {
  return <EmptyState role="status" title="No car is free at that time" description="Try another start time, or a shorter booking." />;
}
