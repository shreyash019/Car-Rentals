import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCardSkeleton } from "@car-rentals/web-kit/views";
import { ForgotPassword } from "@/features/auth";

export const metadata: Metadata = { title: "Reset password" };

export default function Page() {
  return (
    <main className="page-container flex-1 py-6 lg:py-10">
      <Suspense fallback={<AuthCardSkeleton fields={1} />}>
        <ForgotPassword />
      </Suspense>
    </main>
  );
}
