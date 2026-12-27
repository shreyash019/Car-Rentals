import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { Handover } from "@/features/centre-desk";

export const metadata: Metadata = { title: "Handover" };

export default function Page({ params }: PageProps<"/centre-desk/[bookingId]/handover">) {
  return (
    <>
      <h1>Handover</h1>
      <Suspense fallback={<PanelSkeleton panels={2} />}>
        {params.then(({ bookingId }) => (
          <Handover bookingId={bookingId} />
        ))}
      </Suspense>
    </>
  );
}
