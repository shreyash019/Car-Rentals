import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@car-rentals/web-kit/views";
import { DeskList } from "@/features/centre-desk";

export const metadata: Metadata = { title: "Centre desk" };

export default function Page() {
  return (
    <>
      <h1>Centre desk</h1>
      <Suspense fallback={<ListSkeleton />}>
        <DeskList />
      </Suspense>
    </>
  );
}
