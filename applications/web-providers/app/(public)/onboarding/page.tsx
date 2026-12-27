import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCardSkeleton } from "@car-rentals/web-kit/views";
import { Onboarding } from "@/features/onboarding";

export const metadata: Metadata = { title: "Become a partner" };

export default function Page() {
  return (
    <main className="page-container section flex-1">
      <Suspense fallback={<AuthCardSkeleton fields={5} />}>
        <Onboarding />
      </Suspense>
    </main>
  );
}
