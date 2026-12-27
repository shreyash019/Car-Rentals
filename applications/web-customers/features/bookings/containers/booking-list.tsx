"use client";

import { LoadError } from "@car-rentals/web-kit/views";
import { useBookingList } from "../hooks/use-booking-list";
import { BookingListSkeleton, BookingListView } from "../views/booking-list-view";

export function BookingList() {
  const list = useBookingList();
  if (list.status === "LOADING") return <BookingListSkeleton />;
  if (list.status === "ERROR") return <LoadError title="We couldn't load your bookings" {...list} />;
  return <BookingListView {...list} />;
}
