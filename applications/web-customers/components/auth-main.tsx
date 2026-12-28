import type { ReactNode } from "react";

/** Frame of the login and sign-up pages: the form on a band of color. */
export function AuthMain({ children }: { children: ReactNode }) {
  return (
    <main className="flex-1 bg-sky">
      <div className="page-container py-6 lg:py-10">{children}</div>
    </main>
  );
}
