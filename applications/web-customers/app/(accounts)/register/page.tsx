import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCardSkeleton, Register } from "@/features/auth";

export const metadata: Metadata = { title: "Sign up" };

export default function Page() {
  return (
    <main className="page-container section flex-1">
      <Suspense fallback={<AuthCardSkeleton fields={6} />}>
        <Register />
      </Suspense>
    </main>
  );
}
