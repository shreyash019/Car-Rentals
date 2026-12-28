import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionLayoutSkeleton } from "@/components/action-box";
import { PageMain } from "@/components/page-main";
import { RequireLogin } from "@/features/auth";
import { BookingDetails } from "@/features/bookings";

export const metadata: Metadata = { title: "Booking details" };

export default function Page({ params }: PageProps<"/bookings/[bookingId]">) {
  const skeleton = <ActionLayoutSkeleton />;
  return (
    <PageMain title="Booking details">
      <Suspense fallback={skeleton}>
        {params.then(({ bookingId }) => (
          <RequireLogin skeleton={skeleton}>
            <BookingDetails bookingId={bookingId} />
          </RequireLogin>
        ))}
      </Suspense>
    </PageMain>
  );
}
