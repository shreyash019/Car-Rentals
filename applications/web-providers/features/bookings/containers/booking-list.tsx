"use client";

import { ListSkeleton, LoadError } from "@car-rentals/web-kit/views";
import { useBookingList } from "../hooks/use-booking-list";
import { BookingListView } from "../views/booking-list-view";

export function BookingList() {
  const list = useBookingList();
  if (list.status === "LOADING") return <ListSkeleton />;
  if (list.status === "ERROR") return <LoadError title="We couldn't load the bookings" {...list} />;
  return <BookingListView {...list} />;
}
