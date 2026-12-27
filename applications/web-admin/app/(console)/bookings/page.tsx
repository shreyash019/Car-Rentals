import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@car-rentals/web-kit/views";
import { BookingList } from "@/features/bookings";

export const metadata: Metadata = { title: "Bookings" };

export default function Page() {
  return (
    <>
      <h1>Bookings</h1>
      <Suspense fallback={<ListSkeleton />}>
        <BookingList />
      </Suspense>
    </>
  );
}
