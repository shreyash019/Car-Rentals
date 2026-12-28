import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionLayoutSkeleton } from "@/components/action-box";
import { PageMain } from "@/components/page-main";
import { RequireLogin } from "@/features/auth";
import { Checkout } from "@/features/checkout";

export const metadata: Metadata = { title: "Pay for your booking" };

export default function Page({ params }: PageProps<"/checkout/[bookingId]">) {
  const skeleton = <ActionLayoutSkeleton />;
  return (
    <PageMain title="Pay for your booking">
      <Suspense fallback={skeleton}>
        {params.then(({ bookingId }) => (
          <RequireLogin skeleton={skeleton}>
            <Checkout bookingId={bookingId} />
          </RequireLogin>
        ))}
      </Suspense>
    </PageMain>
  );
}
