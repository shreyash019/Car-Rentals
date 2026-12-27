import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@car-rentals/web-kit/views";
import { PeopleList } from "@/features/people";

export const metadata: Metadata = { title: "Partners" };

export default function Page() {
  return (
    <>
      <h1>Partners</h1>
      <Suspense fallback={<ListSkeleton />}>
        <PeopleList name="partners" />
      </Suspense>
    </>
  );
}
