import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCardSkeleton } from "@car-rentals/web-kit/views";
import { AuthMain } from "@/components/auth-main";
import { Register } from "@/features/auth";

export const metadata: Metadata = { title: "Sign up" };

export default function Page() {
  return (
    <AuthMain>
      <Suspense fallback={<AuthCardSkeleton fields={6} />}>
        <Register />
      </Suspense>
    </AuthMain>
  );
}
