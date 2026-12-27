import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { Overview } from "@/features/overview";

export const metadata: Metadata = { title: "Overview" };

export default function Page() {
  return (
    <>
      <h1>Overview</h1>
      <Suspense fallback={<PanelSkeleton />}>
        <Overview />
      </Suspense>
    </>
  );
}
