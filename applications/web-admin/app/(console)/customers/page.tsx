import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@car-rentals/web-kit/views";
import { PeopleList } from "@/features/people";

export const metadata: Metadata = { title: "Customers" };

export default function Page() {
  return (
    <>
      <h1>Customers</h1>
      <Suspense fallback={<ListSkeleton />}>
        <PeopleList name="customers" />
      </Suspense>
    </>
  );
}
