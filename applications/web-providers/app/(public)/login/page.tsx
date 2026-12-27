import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCardSkeleton } from "@car-rentals/web-kit/views";
import { Login } from "@/features/auth";

export const metadata: Metadata = { title: "Partner log in" };

export default function Page() {
  return (
    <main className="page-container section flex-1">
      <Suspense fallback={<AuthCardSkeleton fields={2} />}>
        <Login />
      </Suspense>
    </main>
  );
}
