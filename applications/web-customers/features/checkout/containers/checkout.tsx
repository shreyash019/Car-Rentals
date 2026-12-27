"use client";

import { IS_DEMO } from "@car-rentals/demo-panel";
import { FactList, LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { useCheckout } from "../hooks/use-checkout";
import { CheckoutClosedView, CheckoutView } from "../views/checkout-view";

export function Checkout({ bookingId }: { bookingId: string }) {
  const state = useCheckout(bookingId);
  if (state.status === "LOADING") return <PanelSkeleton />;
  if (state.status === "ERROR") return <LoadError title="We couldn't load this payment" {...state} />;
  const { checkout, searchAgainHref, canPay, ...form } = state;
  if (!canPay && checkout.status !== "READY" && checkout.status !== "FAILED") {
    return <CheckoutClosedView bookingId={bookingId} status={checkout.status} searchAgainHref={searchAgainHref} />;
  }
  return <CheckoutView {...form} checkout={checkout} facts={<FactList facts={checkout.facts} />} isDemo={IS_DEMO} />;
}
