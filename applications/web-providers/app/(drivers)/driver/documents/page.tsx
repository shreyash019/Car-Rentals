import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { DriverDocuments } from "@/features/driver-documents";

export const metadata: Metadata = { title: "Driving licence" };

export default function Page() {
  return (
    <>
      <h1>Driving licence</h1>
      <Suspense fallback={<PanelSkeleton />}>
        <DriverDocuments />
      </Suspense>
    </>
  );
}
