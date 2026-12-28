import Link from "next/link";
import { Alert, Button, EmptyState, PriceBreakdown, Skeleton, buttonVariants } from "@car-rentals/ui";
import type { CarOfferState } from "../hooks/use-car-offer";

export function CarOfferView({ offer, licence, problem }: Pick<CarOfferState, "offer" | "licence" | "problem">) {
  return (
    <>
      <PriceBreakdown lines={offer.price.lines} total={offer.price.total} note={offer.depositNote} className="border-t border-border pt-4" />
      <p role="status" className="text-small text-muted-foreground">
        This price is valid until {offer.validUntil}.
      </p>
      {problem && <Alert tone="warning">{problem}</Alert>}
      {licence && (
        <Alert
          tone={licence.state.tone === "danger" ? "danger" : "info"}
          title={licence.title}
          action={
            <Link href={licence.href} className={buttonVariants({ size: "sm" })}>
              {licence.canUpload ? "Send your licence" : "See your licence"}
            </Link>
          }
        >
          {licence.message}
        </Alert>
      )}
    </>
  );
}

export function BookCarAction({ loginHref, isBusy, onBook }: Pick<CarOfferState, "loginHref" | "isBusy" | "onBook">) {
  if (loginHref) {
    return (
      <Link href={loginHref} className={buttonVariants({ size: "lg", fullWidth: true })}>
        Log in to book
      </Link>
    );
  }
  return (
    <Button size="lg" fullWidth onClick={onBook} loading={isBusy}>
      Book this car
    </Button>
  );
}

export function TimesNeededView() {
  return (
    <div>
      <p className="font-medium">When do you need it?</p>
      <p className="text-small text-muted-foreground">Choose a pick-up and return time to see the price.</p>
    </div>
  );
}

export function CheckTimesView() {
  return (
    <Alert tone="warning" role="status" title="Check your search">
      A time is missing or has already passed. Choose both times again.
    </Alert>
  );
}

export function CarOfferSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4 border-t border-border pt-4">
      <span className="sr-only">Loading…</span>
      <Skeleton className="h-6" />
      <Skeleton className="h-6" />
      <Skeleton className="h-6" />
      <Skeleton className="h-8" />
      <Skeleton className="h-12" />
    </div>
  );
}

export function NotFreeView() {
  return (
    <EmptyState
      role="status"
      icon={false}
      className="p-0"
      title="This car is taken at that time"
      description="Choose other times. The calendar on this page shows the days when it is taken."
    />
  );
}

export function CentreClosedView() {
  return (
    <EmptyState
      role="status"
      icon={false}
      className="p-0"
      title="The centre is closed at that time"
      description="Choose a pick-up and return time within the opening hours of the centre. You find them on this page."
    />
  );
}
