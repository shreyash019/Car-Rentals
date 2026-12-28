import type { ReactNode } from "react";
import Link from "next/link";
import type { OfferView } from "@car-rentals/core";
import { Alert, Button, EmptyState, PriceBreakdown, buttonVariants } from "@car-rentals/ui";
import type { HourlyOffersState } from "../hooks/use-hourly-offers";

type HourlyTypesViewProps = HourlyOffersState["search"] & {
  /** The car types to choose from, or why there are none. */
  children: ReactNode;
};

export function HourlyTypesView({ pickup, when, validUntil, children }: HourlyTypesViewProps) {
  return (
    <section aria-labelledby="hourly-offers" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="hourly-offers" className="text-h3">
          Choose a car type
        </h2>
        <p role="status" className="text-small text-muted-foreground">
          From {pickup}, {when}.{validUntil && ` Prices are valid until ${validUntil}.`}
        </p>
      </div>
      {children}
    </section>
  );
}

export function EstimateView({ price }: Pick<OfferView, "price">) {
  return (
    <PriceBreakdown
      lines={price.lines}
      total={price.total}
      totalLabel="Estimate"
      note="You pay this before the trip. At the end, you pay the difference or get it back."
    />
  );
}

type BookHourlyActionProps = Pick<HourlyOffersState, "problem" | "loginHref" | "isBusy" | "onBook"> & Pick<OfferView, "title">;

export function BookHourlyAction({ title, problem, loginHref, isBusy, onBook }: BookHourlyActionProps) {
  return (
    <>
      {problem && <ProblemView problem={problem} />}
      {loginHref ? (
        <Link href={loginHref} className={buttonVariants({ size: "lg", fullWidth: true })}>
          Log in to book
        </Link>
      ) : (
        <Button size="lg" fullWidth onClick={onBook} loading={isBusy}>
          Choose {title}
        </Button>
      )}
    </>
  );
}

export function ProblemView({ problem }: { problem: string }) {
  return <Alert tone="warning">{problem}</Alert>;
}

export function NoCarFreeView() {
  return <EmptyState role="status" title="No car is free at that time" description="Try another start time, or a shorter booking." />;
}
