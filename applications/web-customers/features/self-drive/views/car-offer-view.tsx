import Link from "next/link";
import { Alert, Button, Card, EmptyState, PriceBreakdown, buttonVariants } from "@car-rentals/ui";
import type { CarOfferState } from "../hooks/use-car-offer";

export function CarOfferView({ offer, loginHref, licence, problem, isBusy, onBook }: Omit<CarOfferState, "status">) {
  return (
    <Card>
      <h3>Your price</h3>
      <p role="status" className="text-muted-foreground">
        {offer.when}. This price is valid until {offer.validUntil}.
      </p>
      <PriceBreakdown lines={offer.price.lines} total={offer.price.total} note={offer.depositNote} />
      {problem && <Alert tone="warning">{problem}</Alert>}
      {loginHref ? (
        <Link href={loginHref} className={buttonVariants({ size: "lg", fullWidth: true })}>
          Log in to book
        </Link>
      ) : licence ? (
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
      ) : (
        <Button size="lg" fullWidth onClick={onBook} loading={isBusy}>
          Book this car
        </Button>
      )}
    </Card>
  );
}

export function NotFreeView() {
  return (
    <EmptyState
      role="status"
      title="This car is taken at that time"
      description="Choose other times. The calendar on this page shows the days when it is taken."
    />
  );
}

export function CentreClosedView() {
  return (
    <EmptyState
      role="status"
      title="The centre is closed at that time"
      description="Choose a pick-up and return time within the opening hours of the centre. You find them on this page."
    />
  );
}
