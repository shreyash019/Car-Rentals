import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountListSkeleton, Payments } from "@/features/account";
import { RequireLogin } from "@/features/auth";

export const metadata: Metadata = { title: "Your payments" };

export default function Page() {
  const skeleton = <AccountListSkeleton />;
  return (
    <>
      <h1 className="text-h2">Your payments</h1>
      <Suspense fallback={skeleton}>
        <RequireLogin skeleton={skeleton}>
          <Payments />
        </RequireLogin>
      </Suspense>
    </>
  );
}
