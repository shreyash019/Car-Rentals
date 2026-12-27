import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@car-rentals/web-kit/views";
import { DriverTripList } from "@/features/driver-trips";

export const metadata: Metadata = { title: "Trips" };

export default function Page() {
  return (
    <>
      <h1>Trips</h1>
      <Suspense fallback={<ListSkeleton />}>
        <DriverTripList />
      </Suspense>
    </>
  );
}
