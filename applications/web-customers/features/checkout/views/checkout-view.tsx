import type { ReactNode } from "react";
import Link from "next/link";
import type { CheckoutStatus } from "@car-rentals/core";
import { Alert, Button, Card, EmptyState, PriceBreakdown, buttonVariants } from "@car-rentals/ui";
import type { CheckoutState } from "../hooks/use-checkout";

type CheckoutViewProps = Pick<CheckoutState, "checkout" | "hasFailed" | "error" | "isBusy" | "onPay"> & { facts: ReactNode; isDemo: boolean };

export function CheckoutView({ checkout, facts, isDemo, hasFailed, error, isBusy, onPay }: CheckoutViewProps) {
  return (
    <Card className="max-w-2xl">
      <h2 className="text-h3">{checkout.modeLabel}</h2>
      {facts}
      <PriceBreakdown lines={checkout.price.lines} total={checkout.price.total} className="border-t border-border pt-4" />
      {hasFailed && (
        <Alert tone="warning" title="The last payment didn't go through">
          You can try again.
        </Alert>
      )}
      {error && <Alert tone="danger">{error}</Alert>}
      {isDemo && <Alert title="This is a demo">No real money is taken, and we never ask for card details.</Alert>}
      <Button size="lg" variant="highlight" fullWidth onClick={onPay} loading={isBusy}>
        Pay {checkout.total}
      </Button>
    </Card>
  );
}

type Closed = Exclude<CheckoutStatus, "READY" | "FAILED">;

const CLOSED: Record<Closed, { title: string; description: string; path: string; link: string }> = {
  NOT_YET: { title: "Your trip isn't finished yet", description: "You pay for a cab after you arrive.", path: "/track", link: "Follow your trip" },
  PROCESSING: { title: "Your payment is on its way", description: "Please don't pay again. We're waiting for the result.", path: "", link: "See the payment" },
  PAID: { title: "This is already paid", description: "There's nothing left to pay.", path: "/receipt", link: "See the receipt" },
  CLOSED: { title: "There's nothing to pay", description: "This booking was cancelled or has expired.", path: "", link: "See the booking" },
};

/** Why someone can't pay now, and where to go. */
export function CheckoutClosedView({ bookingId, status }: { bookingId: string; status: Closed }) {
  const { title, description, path, link } = CLOSED[status];
  return (
    <EmptyState
      title={title}
      description={description}
      action={
        <Link href={status === "PROCESSING" ? `/checkout/${bookingId}/result` : `/bookings/${bookingId}${path}`} className={buttonVariants()}>
          {link}
        </Link>
      }
    />
  );
}
