import { Suspense } from "react";
import { AccountNav } from "@/features/account";

export default function Layout({ children }: LayoutProps<"/account">) {
  return (
    <main className="page-container section flex flex-1 gap-gutter">
      {/* Smaller screens have the same links in the account menu of the header. */}
      <div className="hidden w-56 shrink-0 lg:block">
        <Suspense>
          <AccountNav />
        </Suspense>
      </div>
      <div className="stack min-w-0 flex-1">{children}</div>
    </main>
  );
}
