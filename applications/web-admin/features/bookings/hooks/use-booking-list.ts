import type { FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { BOOKING_MODE_OPTIONS, adminBookingFilterSchema, toAdminBookingPage } from "@car-rentals/core";
import { toLoadable, toSearchHref, useScrollToList } from "@car-rentals/web-kit";
import { readSearch } from "@/features/list";
import { services } from "@/lib/services";

const PATH = "/bookings";

export function useBookingList() {
  const router = useRouter();
  const filters = adminBookingFilterSchema.parse(Object.fromEntries(useSearchParams()));
  const listRef = useScrollToList(filters.page);
  const bookings = toLoadable(useQuery({ queryKey: ["admin", "bookings"], queryFn: () => services.adminBookings.list() }));
  if (bookings.status !== "READY") return bookings;

  const { tab, mode, q } = filters;
  const { items, tabs, ...page } = toAdminBookingPage(bookings.data, filters);
  // The page is left out: another tab, mode or search starts at page 1.
  const show = (next: { tab?: string; mode?: string; q?: string }) => router.replace(toSearchHref(PATH, { tab, mode, q, ...next }), { scroll: false });
  return {
    status: "READY",
    listRef,
    bookings: items.map((b) => ({ ...b, href: `${PATH}/${b.id}` })),
    ...page,
    q,
    onSearch: (event: FormEvent<HTMLFormElement>) => show({ q: readSearch(event) }),
    tab,
    tabs,
    onTab: (value: string) => show({ tab: value }),
    mode,
    modeOptions: BOOKING_MODE_OPTIONS,
    onMode: (value: string) => show({ mode: value }),
    getPageHref: (number: number) => toSearchHref(PATH, { tab, mode, q, page: number === 1 ? "" : number }),
  } as const;
}
export type BookingListState = Extract<ReturnType<typeof useBookingList>, { status: "READY" }>;
