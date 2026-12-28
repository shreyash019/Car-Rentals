import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCardSkeleton } from "@car-rentals/web-kit/views";
import { Register } from "@/features/auth";

export const metadata: Metadata = { title: "Sign up" };

export default function Page() {
  return (
    <main className="page-container flex-1 py-6 lg:py-10">
      <Suspense fallback={<AuthCardSkeleton fields={6} />}>
        <Register />
      </Suspense>
    </main>
  );
}
