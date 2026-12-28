import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountListSkeleton } from "@/features/account";
import { RequireLogin } from "@/features/auth";
import { ProblemList } from "@/features/problems";

export const metadata: Metadata = { title: "Reported problems" };

export default function Page() {
  const skeleton = <AccountListSkeleton />;
  return (
    <>
      <h1 className="text-h2">Reported problems</h1>
      <Suspense fallback={skeleton}>
        <RequireLogin skeleton={skeleton}>
          <ProblemList />
        </RequireLogin>
      </Suspense>
    </>
  );
}
