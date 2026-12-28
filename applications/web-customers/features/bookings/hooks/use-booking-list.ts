import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { BOOKING_MODE_OPTIONS, bookingFilterSchema, toBookingPage } from "@car-rentals/core";
import { toSearchHref, toLoadable, useScrollToList } from "@car-rentals/web-kit";
import { services } from "@/lib/services";
import { useNeedsYou } from "./use-needs-you";

const PATH = "/bookings";

/** The part of the list that is in the link. */
export function useBookingList() {
  const router = useRouter();
  const filters = bookingFilterSchema.parse(Object.fromEntries(useSearchParams()));
  const listRef = useScrollToList(filters.page);
  const bookings = toLoadable(useQuery({ queryKey: ["bookings"], queryFn: () => services.bookings.list() }));
  const needsYou = useNeedsYou();
  if (bookings.status !== "READY") return bookings;
  // Both parts appear together, so the list doesn't jump.
  if (needsYou.isLoading) return { status: "LOADING" } as const;

  const { tab, mode } = filters;
  const { items, tabs, ...page } = toBookingPage(bookings.data, filters);
  // The page is left out: another tab or mode starts at page 1.
  const show = (next: { tab?: string; mode?: string }) => router.replace(toSearchHref(PATH, { tab, mode, ...next }), { scroll: false });
  return {
    status: "READY",
    listRef,
    needsYou: needsYou.toList(bookings.data),
    hasBookings: bookings.data.length > 0,
    bookings: items,
    ...page,
    tab,
    tabs,
    onTab: (value: string) => show({ tab: value }),
    mode,
    modeOptions: BOOKING_MODE_OPTIONS,
    onMode: (value: string) => show({ mode: value }),
    getPageHref: (number: number) => toSearchHref(PATH, { tab, mode, page: number === 1 ? "" : number }),
  } as const;
}
export type BookingListState = Extract<ReturnType<typeof useBookingList>, { status: "READY" }>;
