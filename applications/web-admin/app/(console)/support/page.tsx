import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@car-rentals/web-kit/views";
import { ProblemList } from "@/features/problems";

export const metadata: Metadata = { title: "Problems" };

export default function Page() {
  return (
    <>
      <h1>Problems</h1>
      <Suspense fallback={<ListSkeleton />}>
        <ProblemList />
      </Suspense>
    </>
  );
}
