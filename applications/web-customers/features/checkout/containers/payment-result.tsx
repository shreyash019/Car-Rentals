"use client";

import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { usePaymentResult } from "../hooks/use-payment-result";
import { PaymentResultView } from "../views/payment-result-view";

export function PaymentResult({ bookingId }: { bookingId: string }) {
  const result = usePaymentResult(bookingId);
  if (result.status === "LOADING") return <PanelSkeleton />;
  if (result.status === "ERROR") return <LoadError title="We couldn't load the result" {...result} />;
  return <PaymentResultView {...result.data} />;
}
