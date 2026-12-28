import { Suspense } from "react";
import { AccountNav } from "@/features/account";

export default function Layout({ children }: LayoutProps<"/account">) {
  return (
    <main className="page-container flex flex-1 gap-12 py-6 lg:py-8">
      {/* Smaller screens have the same links in the account menu of the header. */}
      <div className="hidden w-56 shrink-0 lg:block">
        <Suspense>
          <AccountNav />
        </Suspense>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-6">{children}</div>
    </main>
  );
}
