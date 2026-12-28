import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCardSkeleton } from "@car-rentals/web-kit/views";
import { AuthMain } from "@/components/auth-main";
import { Login, LoginGuide } from "@/features/auth";

export const metadata: Metadata = { title: "Log in" };

export default function Page() {
  return (
    <AuthMain aside={<LoginGuide />}>
      <Suspense fallback={<AuthCardSkeleton fields={2} />}>
        <Login />
      </Suspense>
    </AuthMain>
  );
}
