import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { BookingDetails } from "@/features/bookings";

export const metadata: Metadata = { title: "Booking details" };

export default function Page({ params }: PageProps<"/bookings/[bookingId]">) {
  return (
    <>
      <h1>Booking details</h1>
      <Suspense fallback={<PanelSkeleton panels={2} />}>
        {params.then(({ bookingId }) => (
          <BookingDetails bookingId={bookingId} />
        ))}
      </Suspense>
    </>
  );
}
