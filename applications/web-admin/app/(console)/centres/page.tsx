import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@car-rentals/web-kit/views";
import { CentreList } from "@/features/settings";

export const metadata: Metadata = { title: "Centres" };

export default function Page() {
  return (
    <>
      <h1>Centres</h1>
      <Suspense fallback={<ListSkeleton />}>
        <CentreList />
      </Suspense>
    </>
  );
}
