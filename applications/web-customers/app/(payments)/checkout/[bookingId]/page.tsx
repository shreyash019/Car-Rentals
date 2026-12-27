import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { RequireLogin } from "@/features/auth";
import { Checkout } from "@/features/checkout";

export const metadata: Metadata = { title: "Pay for your booking" };

export default function Page({ params }: PageProps<"/checkout/[bookingId]">) {
  const skeleton = <PanelSkeleton />;
  return (
    <main className="page-container section stack flex-1">
      <h1>Pay for your booking</h1>
      <Suspense fallback={skeleton}>
        {params.then(({ bookingId }) => (
          <RequireLogin skeleton={skeleton}>
            <Checkout bookingId={bookingId} />
          </RequireLogin>
        ))}
      </Suspense>
    </main>
  );
}
