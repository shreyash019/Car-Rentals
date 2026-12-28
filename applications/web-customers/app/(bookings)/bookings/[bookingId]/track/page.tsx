import type { Metadata } from "next";
import { Suspense } from "react";
import { MapPageSkeleton } from "@/components/map-page";
import { RequireLogin } from "@/features/auth";
import { TripTracker } from "@/features/trip";

export const metadata: Metadata = { title: "Your trip" };

export default function Page({ params }: PageProps<"/bookings/[bookingId]/track">) {
  const skeleton = <MapPageSkeleton title="Your trip" />;
  return (
    <main className="flex-1">
      <Suspense fallback={skeleton}>
        {params.then(({ bookingId }) => (
          <RequireLogin title="Your trip" skeleton={skeleton}>
            <TripTracker bookingId={bookingId} />
          </RequireLogin>
        ))}
      </Suspense>
    </main>
  );
}
