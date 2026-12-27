import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { pageSchema, toPage } from "@car-rentals/core";
import { toLoadable, toSearchHref, useScrollToList } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const PATH = "/drivers";
const PAGE_SIZE = 6;

export function useDriverList() {
  const { page: chosen } = pageSchema.parse(Object.fromEntries(useSearchParams()));
  const listRef = useScrollToList(chosen);
  const drivers = toLoadable(useQuery({ queryKey: ["partner", "drivers"], queryFn: () => services.partnerDrivers.list() }));
  if (drivers.status !== "READY") return drivers;
  const { items, ...page } = toPage(drivers.data, chosen, PAGE_SIZE);
  return {
    status: "READY",
    listRef,
    drivers: items,
    ...page,
    getPageHref: (number: number) => toSearchHref(PATH, { page: number === 1 ? "" : number }),
  } as const;
}
export type DriverListState = Extract<ReturnType<typeof useDriverList>, { status: "READY" }>;
