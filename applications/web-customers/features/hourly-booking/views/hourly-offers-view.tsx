import type { ReactNode } from "react";

type HourlyOffersViewProps = { pickup: string; when: string; children: ReactNode };

export function HourlyOffersView({ pickup, when, children }: HourlyOffersViewProps) {
  return (
    <section aria-labelledby="hourly-offers" className="flex flex-col gap-4">
      <h2 id="hourly-offers">Choose a car type</h2>
      <p role="status" className="text-muted-foreground">
        From {pickup}, {when}. This is an estimate: at the end you pay the difference or get it back.
      </p>
      {children}
    </section>
  );
}
