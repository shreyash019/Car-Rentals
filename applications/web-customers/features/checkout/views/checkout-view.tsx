import Link from "next/link";
import type { CheckoutStatus } from "@car-rentals/core";
import { Alert, Button, EmptyState, PriceBreakdown, buttonVariants } from "@car-rentals/ui";
import type { CheckoutState } from "../hooks/use-checkout";

type PaymentViewProps = Pick<CheckoutState, "checkout" | "hasFailed"> & { isDemo: boolean };

/** What is paid now, and until when. */
export function PaymentView({ checkout, hasFailed, isDemo }: PaymentViewProps) {
  return (
    <>
      <PriceBreakdown lines={checkout.price.lines} total={checkout.price.total} totalLabel={checkout.totalLabel} note={checkout.priceNote} />
      {hasFailed && (
        <Alert tone="warning" title="The last payment didn't go through">
          You can try again.
        </Alert>
      )}
      {checkout.payBy && <p className="text-small">We keep this car for you until {checkout.payBy}.</p>}
      {isDemo && <Alert title="This is a demo">No real money is taken, and we never ask for card details.</Alert>}
    </>
  );
}

export function PayAction({ total, error, isBusy, onPay }: Pick<CheckoutState, "error" | "isBusy" | "onPay"> & { total: string }) {
  return (
    <>
      {error && <Alert tone="danger">{error}</Alert>}
      <Button size="lg" fullWidth onClick={onPay} loading={isBusy}>
        Pay {total}
      </Button>
    </>
  );
}

type Closed = Exclude<CheckoutStatus, "READY" | "FAILED">;
type CheckoutClosedViewProps = { bookingId: string; status: Closed; searchAgainHref: string };

const CLOSED: Record<Closed, { title: string; description: string; link: string }> = {
  NOT_YET: { title: "Your trip isn't finished yet", description: "You pay for a cab after you arrive.", link: "Follow your trip" },
  PROCESSING: { title: "Your payment is on its way", description: "Please don't pay again. We're waiting for the result.", link: "See the payment" },
  PAID: { title: "This is already paid", description: "There's nothing left to pay.", link: "See the receipt" },
  EXPIRED: {
    title: "We couldn't keep this car",
    description: "The time to pay ran out, or the car was just taken. You haven't paid anything.",
    link: "Search again",
  },
  CLOSED: { title: "There's nothing to pay", description: "This booking was cancelled.", link: "See the booking" },
};

/** Why someone can't pay now, and where to go. */
export function CheckoutClosedView({ bookingId, status, searchAgainHref }: CheckoutClosedViewProps) {
  const { title, description, link } = CLOSED[status];
  const hrefs: Record<Closed, string> = {
    NOT_YET: `/bookings/${bookingId}/track`,
    PROCESSING: `/checkout/${bookingId}/result`,
    PAID: `/bookings/${bookingId}/receipt`,
    EXPIRED: searchAgainHref,
    CLOSED: `/bookings/${bookingId}`,
  };
  return (
    <EmptyState
      role="status"
      title={title}
      description={description}
      action={
        <Link href={hrefs[status]} className={buttonVariants()}>
          {link}
        </Link>
      }
    />
  );
}
