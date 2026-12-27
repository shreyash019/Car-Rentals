import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { CabConfirm } from "@/features/cab-booking";

export const metadata: Metadata = { title: "Confirm your cab" };

export default function Page() {
  return (
    <main className="page-container section stack flex-1">
      <h1>Confirm your cab</h1>
      <Suspense fallback={<PanelSkeleton panels={2} />}>
        <CabConfirm />
      </Suspense>
    </main>
  );
}
