import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCardSkeleton } from "@car-rentals/web-kit/views";
import { AuthMain } from "@/components/auth-main";
import { ForgotPassword } from "@/features/auth";

export const metadata: Metadata = { title: "Reset password" };

export default function Page() {
  return (
    <AuthMain>
      <Suspense fallback={<AuthCardSkeleton fields={1} />}>
        <ForgotPassword />
      </Suspense>
    </AuthMain>
  );
}
