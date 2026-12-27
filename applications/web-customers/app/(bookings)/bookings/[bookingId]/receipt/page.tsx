import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { RequireLogin } from "@/features/auth";
import { Receipt } from "@/features/bookings";

export const metadata: Metadata = { title: "Receipt" };

export default function Page({ params }: PageProps<"/bookings/[bookingId]/receipt">) {
  const skeleton = <PanelSkeleton />;
  return (
    <main className="page-container section stack flex-1">
      <h1>Receipt</h1>
      <Suspense fallback={skeleton}>
        {params.then(({ bookingId }) => (
          <RequireLogin skeleton={skeleton}>
            <Receipt bookingId={bookingId} />
          </RequireLogin>
        ))}
      </Suspense>
    </main>
  );
}
