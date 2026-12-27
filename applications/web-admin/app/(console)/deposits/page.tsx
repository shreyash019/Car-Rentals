import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@car-rentals/web-kit/views";
import { MoneyList } from "@/features/money";

export const metadata: Metadata = { title: "Deposits" };

export default function Page() {
  return (
    <>
      <h1>Deposits</h1>
      <Suspense fallback={<ListSkeleton />}>
        <MoneyList name="deposits" />
      </Suspense>
    </>
  );
}
