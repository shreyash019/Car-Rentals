import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { RequireLogin } from "@/features/auth";
import { BookingDetails } from "@/features/bookings";

export const metadata: Metadata = { title: "Booking details" };

export default function Page({ params }: PageProps<"/bookings/[bookingId]">) {
  const skeleton = <PanelSkeleton panels={2} />;
  return (
    <main className="page-container section stack flex-1">
      <h1>Booking details</h1>
      <Suspense fallback={skeleton}>
        {params.then(({ bookingId }) => (
          <RequireLogin skeleton={skeleton}>
            <BookingDetails bookingId={bookingId} />
          </RequireLogin>
        ))}
      </Suspense>
    </main>
  );
}
