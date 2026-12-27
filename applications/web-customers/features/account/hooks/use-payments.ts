import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { pageSchema, toPage } from "@car-rentals/core";
import { toSearchHref, toLoadable, useScrollToList } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const PAGE_SIZE = 6;

export function usePayments() {
  const { page: chosen } = pageSchema.parse(Object.fromEntries(useSearchParams()));
  const listRef = useScrollToList(chosen);
  const payments = toLoadable(useQuery({ queryKey: ["payments"], queryFn: () => services.payments.list() }));
  if (payments.status !== "READY") return payments;
  const { items, ...page } = toPage(payments.data, chosen, PAGE_SIZE);
  return {
    status: "READY",
    listRef,
    ...page,
    payments: items,
    getPageHref: (number: number) => toSearchHref("/account/payments", { page: number === 1 ? "" : number }),
  } as const;
}
export type PaymentsState = Extract<ReturnType<typeof usePayments>, { status: "READY" }>;
