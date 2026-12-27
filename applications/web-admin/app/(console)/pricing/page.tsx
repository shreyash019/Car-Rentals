import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { Rates } from "@/features/settings";

export const metadata: Metadata = { title: "Prices" };

export default function Page() {
  return (
    <>
      <h1>Prices</h1>
      <Suspense fallback={<PanelSkeleton />}>
        <Rates />
      </Suspense>
    </>
  );
}
