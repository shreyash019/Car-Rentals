import type { Metadata } from "next";
import { Suspense } from "react";
import { SectionSkeleton } from "@/components/section-skeleton";
import { Profile } from "@/features/account";
import { RequireLogin } from "@/features/auth";

export const metadata: Metadata = { title: "Your profile" };

export default function Page() {
  const skeleton = <SectionSkeleton />;
  return (
    <>
      <h1 className="text-h2">Your profile</h1>
      <Suspense fallback={skeleton}>
        <RequireLogin skeleton={skeleton}>
          <Profile />
        </RequireLogin>
      </Suspense>
    </>
  );
}
