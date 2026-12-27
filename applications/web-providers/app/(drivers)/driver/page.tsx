import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { DriverHome } from "@/features/driver-home";

export const metadata: Metadata = { title: "Your day" };

export default function Page() {
  return (
    <>
      <h1>Your day</h1>
      <Suspense fallback={<PanelSkeleton />}>
        <DriverHome />
      </Suspense>
    </>
  );
}
