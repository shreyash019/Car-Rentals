import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@/components";
import { RequireLogin } from "@/features/auth";
import { TripTracker } from "@/features/cab-booking";

export const metadata: Metadata = { title: "Your trip" };

export default function Page({ params }: PageProps<"/bookings/[bookingId]/track">) {
  const skeleton = <PanelSkeleton panels={2} />;
  return (
    <main className="page-container section stack flex-1">
      <h1>Your trip</h1>
      <Suspense fallback={skeleton}>
        {params.then(({ bookingId }) => (
          <RequireLogin skeleton={skeleton}>
            <TripTracker bookingId={bookingId} />
          </RequireLogin>
        ))}
      </Suspense>
    </main>
  );
}
