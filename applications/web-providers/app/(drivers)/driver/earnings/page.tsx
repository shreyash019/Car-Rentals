import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@car-rentals/web-kit/views";
import { DriverEarnings } from "@/features/earnings";

export const metadata: Metadata = { title: "Earnings" };

export default function Page() {
  return (
    <>
      <h1>Earnings</h1>
      <Suspense fallback={<ListSkeleton />}>
        <DriverEarnings />
      </Suspense>
    </>
  );
}
