import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCardSkeleton } from "@car-rentals/web-kit/views";
import { AuthMain } from "@/components/auth-main";
import { Verify } from "@/features/auth";

export const metadata: Metadata = { title: "Check your email" };

export default function Page() {
  return (
    <AuthMain>
      <Suspense fallback={<AuthCardSkeleton fields={1} />}>
        <Verify />
      </Suspense>
    </AuthMain>
  );
}
