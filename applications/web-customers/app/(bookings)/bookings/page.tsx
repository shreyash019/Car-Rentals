import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireLogin } from "@/features/auth";
import { BookingList, BookingListSkeleton } from "@/features/bookings";

export const metadata: Metadata = { title: "Your bookings" };

export default function Page() {
  const skeleton = <BookingListSkeleton />;
  return (
    <main className="page-container section stack flex-1">
      <h1>Your bookings</h1>
      <Suspense fallback={skeleton}>
        <RequireLogin skeleton={skeleton}>
          <BookingList />
        </RequireLogin>
      </Suspense>
    </main>
  );
}
