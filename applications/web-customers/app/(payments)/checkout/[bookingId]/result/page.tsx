import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { RequireLogin } from "@/features/auth";
import { PaymentResult } from "@/features/checkout";

export const metadata: Metadata = { title: "Payment" };

export default function Page({ params }: PageProps<"/checkout/[bookingId]/result">) {
  const skeleton = <PanelSkeleton />;
  return (
    <main className="page-container section stack flex-1">
      <h1>Payment</h1>
      <Suspense fallback={skeleton}>
        {params.then(({ bookingId }) => (
          <RequireLogin skeleton={skeleton}>
            <PaymentResult bookingId={bookingId} />
          </RequireLogin>
        ))}
      </Suspense>
    </main>
  );
}
