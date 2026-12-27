import type { Metadata } from "next";
import { Suspense } from "react";
import { ListSkeleton } from "@car-rentals/web-kit/views";
import { RequireLogin } from "@/features/auth";
import { ProblemList } from "@/features/problems";

export const metadata: Metadata = { title: "Reported problems" };

export default function Page() {
  const skeleton = <ListSkeleton />;
  return (
    <>
      <h1>Reported problems</h1>
      <Suspense fallback={skeleton}>
        <RequireLogin skeleton={skeleton}>
          <ProblemList />
        </RequireLogin>
      </Suspense>
    </>
  );
}
