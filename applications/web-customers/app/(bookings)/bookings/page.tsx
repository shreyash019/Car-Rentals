import type { Metadata } from "next";
import { Suspense } from "react";
import { PageMain } from "@/components/page-main";
import { RequireLogin } from "@/features/auth";
import { BookingList, BookingListSkeleton } from "@/features/bookings";

export const metadata: Metadata = { title: "Your bookings" };

export default function Page() {
  const skeleton = <BookingListSkeleton />;
  return (
    <PageMain title="Your bookings">
      <Suspense fallback={skeleton}>
        <RequireLogin skeleton={skeleton}>
          <BookingList />
        </RequireLogin>
      </Suspense>
    </PageMain>
  );
}
