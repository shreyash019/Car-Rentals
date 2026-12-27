"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { usePayments } from "../hooks/use-payments";
import { AccountListSkeleton } from "../views/account-list-skeleton";
import { PaymentsView } from "../views/payments-view";

export function Payments() {
  const payments = usePayments();
  if (payments.status === "LOADING") return <AccountListSkeleton />;
  if (payments.status === "ERROR") return <LoadError title="We couldn't load your payments" {...payments} />;
  return <PaymentsView {...payments} />;
}
