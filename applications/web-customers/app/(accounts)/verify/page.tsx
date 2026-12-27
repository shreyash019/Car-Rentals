import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCardSkeleton } from "@car-rentals/web-kit/views";
import { Verify } from "@/features/auth";

export const metadata: Metadata = { title: "Check your email" };

export default function Page() {
  return (
    <main className="page-container section flex-1">
      <Suspense fallback={<AuthCardSkeleton fields={1} />}>
        <Verify />
      </Suspense>
    </main>
  );
}
