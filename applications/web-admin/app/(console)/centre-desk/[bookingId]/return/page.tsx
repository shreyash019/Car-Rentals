import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { Return } from "@/features/centre-desk";

export const metadata: Metadata = { title: "Return" };

export default function Page({ params }: PageProps<"/centre-desk/[bookingId]/return">) {
  return (
    <>
      <h1>Return</h1>
      <Suspense fallback={<PanelSkeleton panels={2} />}>
        {params.then(({ bookingId }) => (
          <Return bookingId={bookingId} />
        ))}
      </Suspense>
    </>
  );
}
