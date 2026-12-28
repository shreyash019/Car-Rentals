import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountListSkeleton, Notifications } from "@/features/account";
import { RequireLogin } from "@/features/auth";

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  const skeleton = <AccountListSkeleton />;
  return (
    <>
      <h1 className="text-h2">Notifications</h1>
      <Suspense fallback={skeleton}>
        <RequireLogin skeleton={skeleton}>
          <Notifications />
        </RequireLogin>
      </Suspense>
    </>
  );
}
