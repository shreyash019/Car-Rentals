import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@car-rentals/web-kit/views";
import { PeopleList } from "@/features/people";

export const metadata: Metadata = { title: "Drivers" };

export default function Page() {
  return (
    <>
      <h1>Drivers</h1>
      <Suspense fallback={<ListSkeleton />}>
        <PeopleList name="drivers" />
      </Suspense>
    </>
  );
}
