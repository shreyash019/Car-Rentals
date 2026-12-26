import { Suspense } from "react";
import { Skeleton } from "@car-rentals/ui";

export default function Page({ params }: PageProps<"/bookings/[bookingId]">) {
  return (
    <main className="page-container section stack flex-1">
      <h1>Booking details</h1>
      <Suspense fallback={<Skeleton className="h-6 w-48" />}>
        {params.then(({ bookingId }) => (
          <p>
            Booking ID: <span className="font-mono">{bookingId}</span>
          </p>
        ))}
      </Suspense>
    </main>
  );
}
