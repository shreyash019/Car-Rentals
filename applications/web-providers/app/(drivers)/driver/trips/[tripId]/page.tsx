import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { DriverTrip } from "@/features/driver-trips";

export const metadata: Metadata = { title: "Trip" };

export default function Page({ params }: PageProps<"/driver/trips/[tripId]">) {
  return (
    <>
      <h1>Trip</h1>
      <Suspense fallback={<PanelSkeleton panels={2} />}>
        {params.then(({ tripId }) => (
          <DriverTrip tripId={tripId} />
        ))}
      </Suspense>
    </>
  );
}
