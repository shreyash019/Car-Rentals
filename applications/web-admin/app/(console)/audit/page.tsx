import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@car-rentals/web-kit/views";
import { History } from "@/features/history";

export const metadata: Metadata = { title: "History" };

export default function Page() {
  return (
    <>
      <h1>History</h1>
      <Suspense fallback={<ListSkeleton />}>
        <History />
      </Suspense>
    </>
  );
}
