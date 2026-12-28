"use client";

import { IS_DEMO } from "@car-rentals/demo-panel";
import { FactList, LoadError } from "@car-rentals/web-kit/views";
import { ActionBox, ActionLayout, ActionLayoutSkeleton } from "@/components/action-box";
import { useCheckout } from "../hooks/use-checkout";
import { CheckoutClosedView, PayAction, PaymentView } from "../views/checkout-view";
import { TripView } from "../views/trip-view";

export function Checkout({ bookingId }: { bookingId: string }) {
  const state = useCheckout(bookingId);
  if (state.status === "LOADING") return <ActionLayoutSkeleton />;
  if (state.status === "ERROR") return <LoadError title="We couldn't load this payment" {...state} />;
  const { checkout, searchAgainHref, canPay, hasFailed, ...payment } = state;
  if (!canPay && checkout.status !== "READY" && checkout.status !== "FAILED") {
    return <CheckoutClosedView bookingId={bookingId} status={checkout.status} searchAgainHref={searchAgainHref} />;
  }
  return (
    <ActionLayout
      box={
        <ActionBox title="Your price" action={<PayAction {...payment} total={checkout.total} />}>
          <PaymentView checkout={checkout} hasFailed={hasFailed} isDemo={IS_DEMO} />
        </ActionBox>
      }
    >
      <TripView {...checkout} facts={<FactList facts={checkout.facts} />} />
    </ActionLayout>
  );
}
