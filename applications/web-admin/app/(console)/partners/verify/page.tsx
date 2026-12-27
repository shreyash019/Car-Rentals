import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@car-rentals/web-kit/views";
import { CheckList } from "@/features/people";

export const metadata: Metadata = { title: "Checks" };

export default function Page() {
  return (
    <>
      <h1>Checks</h1>
      <Suspense fallback={<ListSkeleton />}>
        <CheckList />
      </Suspense>
    </>
  );
}
