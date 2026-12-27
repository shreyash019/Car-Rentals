import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@car-rentals/web-kit/views";
import { Offers } from "@/features/settings";

export const metadata: Metadata = { title: "Offers" };

export default function Page() {
  return (
    <>
      <h1>Offers</h1>
      <Suspense fallback={<ListSkeleton />}>
        <Offers />
      </Suspense>
    </>
  );
}
