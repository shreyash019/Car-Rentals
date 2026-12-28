import type { Metadata } from "next";
import { Suspense } from "react";
import { MapPageSkeleton } from "@/components/map-page";
import { CabConfirm } from "@/features/cab-booking";

export const metadata: Metadata = { title: "Confirm your cab" };

export default function Page() {
  return (
    <main className="flex-1">
      <Suspense fallback={<MapPageSkeleton title="Confirm your cab" />}>
        <CabConfirm />
      </Suspense>
    </main>
  );
}
