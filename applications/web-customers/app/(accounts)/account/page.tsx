import type { Metadata } from "next";
import { Suspense } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { Profile } from "@/features/account";
import { RequireLogin } from "@/features/auth";

export const metadata: Metadata = { title: "Your profile" };

export default function Page() {
  const skeleton = <PanelSkeleton />;
  return (
    <>
      <h1>Your profile</h1>
      <Suspense fallback={skeleton}>
        <RequireLogin skeleton={skeleton}>
          <Profile />
        </RequireLogin>
      </Suspense>
    </>
  );
}
