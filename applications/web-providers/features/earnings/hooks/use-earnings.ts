import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { pageSchema, toPage } from "@car-rentals/core";
import { toLoadable, toSearchHref, useScrollToList } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const PAGE_SIZE = 8;

export function useEarnings() {
  const { page: chosen } = pageSchema.parse(Object.fromEntries(useSearchParams()));
  const listRef = useScrollToList(chosen);
  const earnings = toLoadable(useQuery({ queryKey: ["partner", "earnings"], queryFn: () => services.partnerWork.getEarnings() }));
  if (earnings.status !== "READY") return earnings;
  const { items, ...page } = toPage(earnings.data.earnings, chosen, PAGE_SIZE);
  return {
    status: "READY",
    ...earnings.data,
    earnings: items,
    listRef,
    ...page,
    getPageHref: (number: number) => toSearchHref("/earnings", { page: number === 1 ? "" : number }),
  } as const;
}
export type EarningsState = Extract<ReturnType<typeof useEarnings>, { status: "READY" }>;
