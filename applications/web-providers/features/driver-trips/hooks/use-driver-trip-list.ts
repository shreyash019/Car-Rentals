import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { bookingFilterSchema, toBookingPage } from "@car-rentals/core";
import { toLoadable, toSearchHref, useScrollToList } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const PATH = "/driver/trips";

export function useDriverTripList() {
  const router = useRouter();
  const { tab, page: chosen } = bookingFilterSchema.parse(Object.fromEntries(useSearchParams()));
  const listRef = useScrollToList(chosen);
  const trips = toLoadable(useQuery({ queryKey: ["driver", "trips"], queryFn: () => services.driverTrips.list() }));
  if (trips.status !== "READY") return trips;

  const { items, tabs, ...page } = toBookingPage(trips.data, { tab, mode: "", page: chosen });
  return {
    status: "READY",
    listRef,
    hasTrips: trips.data.length > 0,
    trips: items,
    ...page,
    tab,
    tabs,
    // The page is left out: another tab starts at page 1.
    onTab: (value: string) => router.replace(toSearchHref(PATH, { tab: value }), { scroll: false }),
    getPageHref: (number: number) => toSearchHref(PATH, { tab, page: number === 1 ? "" : number }),
  } as const;
}
export type DriverTripListState = Extract<ReturnType<typeof useDriverTripList>, { status: "READY" }>;
