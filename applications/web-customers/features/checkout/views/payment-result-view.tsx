import Link from "next/link";
import type { CheckoutView } from "@car-rentals/core";
import { AlertTriangleIcon, CheckCircleIcon, EmptyState, Spinner, buttonVariants } from "@car-rentals/ui";

type PaymentResultViewProps = Pick<CheckoutView, "bookingId" | "status" | "mode" | "total" | "payBy">;

/** A cab is paid after the trip, the other modes before it. */
const PAID: Record<CheckoutView["mode"], string> = {
  CAB: "Thank you. Your receipt is ready, and you can rate your driver there.",
  HOURLY: "Your booking is confirmed. Open it before the trip starts to see your driver.",
  SELF_DRIVE: "Your booking is confirmed.",
};

export function PaymentResultView({ bookingId, status, mode, total, payBy }: PaymentResultViewProps) {
  const details = (
    <Link href={`/bookings/${bookingId}`} className={buttonVariants({ variant: "outline" })}>
      See the booking
    </Link>
  );
  switch (status) {
    case "PAID":
      return (
        <EmptyState
          role="status"
          icon={<CheckCircleIcon className="size-8" />}
          classNames={{ icon: "bg-success-subtle text-success-subtle-foreground" }}
          title={`You paid ${total}`}
          description={PAID[mode]}
          action={
            <>
              {mode !== "CAB" && (
                <Link href={`/bookings/${bookingId}`} className={buttonVariants()}>
                  See the booking
                </Link>
              )}
              <Link href={`/bookings/${bookingId}/receipt`} className={buttonVariants({ variant: mode === "CAB" ? "primary" : "outline" })}>
                See the receipt
              </Link>
            </>
          }
        />
      );
    case "PROCESSING":
      return (
        <EmptyState
          role="status"
          icon={<Spinner aria-hidden="true" className="size-8" />}
          title="We're still waiting for the result"
          description="Please don't pay again. This page updates by itself, and you can also close it and come back later."
          action={details}
        />
      );
    case "FAILED":
      return (
        <EmptyState
          role="status"
          icon={<AlertTriangleIcon className="size-8" />}
          classNames={{ icon: "bg-danger-subtle text-danger-subtle-foreground" }}
          title="The payment didn't go through"
          description={payBy ? `${total} is still open. We keep your car until ${payBy}.` : `${total} is still open. You can try again.`}
          action={
            <Link href={`/checkout/${bookingId}`} className={buttonVariants()}>
              Try again
            </Link>
          }
        />
      );
    default:
      return <EmptyState title="There's no payment yet" description="Open the booking to see what comes next." action={details} />;
  }
}
