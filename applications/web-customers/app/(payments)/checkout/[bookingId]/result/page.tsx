import type { Metadata } from "next";
import { Suspense } from "react";
import { PageMain } from "@/components/page-main";
import { RequireLogin } from "@/features/auth";
import { PaymentResult, PaymentResultSkeleton } from "@/features/checkout";

export const metadata: Metadata = { title: "Payment" };

export default function Page({ params }: PageProps<"/checkout/[bookingId]/result">) {
  const skeleton = <PaymentResultSkeleton />;
  return (
    <PageMain title="Payment">
      <Suspense fallback={skeleton}>
        {params.then(({ bookingId }) => (
          <RequireLogin skeleton={skeleton}>
            <PaymentResult bookingId={bookingId} />
          </RequireLogin>
        ))}
      </Suspense>
    </PageMain>
  );
}
