import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { pageSchema, toPage, type DriverEarningsView } from "@car-rentals/core";
import { toLoadable, toSearchHref, useScrollToList } from "@car-rentals/web-kit";

const PAGE_SIZE = 8;

type Money = Omit<DriverEarningsView, "share">;
type EarningsSource<T extends Money> = { queryKey: string[]; load: () => Promise<T>; path: string; bookingsPath: string };

/** Earnings with one page of the list. The same for partners and drivers. */
export function useEarningsPage<T extends Money>({ queryKey, load, path, bookingsPath }: EarningsSource<T>) {
  const { page: chosen } = pageSchema.parse(Object.fromEntries(useSearchParams()));
  const listRef = useScrollToList(chosen);
  const money = toLoadable(useQuery({ queryKey, queryFn: load }));
  if (money.status !== "READY") return money;
  const { next, paid, payouts, earnings } = money.data;
  const { items, ...page } = toPage(earnings, chosen, PAGE_SIZE);
  return {
    status: "READY",
    data: money.data,
    list: {
      next,
      paid,
      payouts,
      earnings: items.map((e) => ({ ...e, href: `${bookingsPath}/${e.bookingId}` })),
      listRef,
      ...page,
      getPageHref: (number: number) => toSearchHref(path, { page: number === 1 ? "" : number }),
    },
  } as const;
}
export type EarningsList = Extract<ReturnType<typeof useEarningsPage>, { status: "READY" }>["list"];
