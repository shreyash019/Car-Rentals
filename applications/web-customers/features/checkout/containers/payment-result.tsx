"use client";

import { FactList, LoadError } from "@car-rentals/web-kit/views";
import { usePaymentResult } from "../hooks/use-payment-result";
import { PaymentResultSkeleton, PaymentResultView } from "../views/payment-result-view";
import { TripView } from "../views/trip-view";

export function PaymentResult({ bookingId }: { bookingId: string }) {
  const result = usePaymentResult(bookingId);
  if (result.status === "LOADING") return <PaymentResultSkeleton />;
  if (result.status === "ERROR") return <LoadError title="We couldn't load the result" {...result} />;
  const { data } = result;
  return <PaymentResultView {...data} trip={<TripView {...data} facts={<FactList facts={data.facts} />} />} />;
}
