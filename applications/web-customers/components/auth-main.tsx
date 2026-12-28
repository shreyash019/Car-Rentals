import type { ReactNode } from "react";

/** Frame of the login and sign-up pages: the form on a band of color. `aside`: next to it on large screens, below it on small ones. */
export function AuthMain({ aside, children }: { aside?: ReactNode; children: ReactNode }) {
  if (!aside) {
    return (
      <main className="flex-1 bg-sky">
        <div className="page-container py-6 lg:py-10">{children}</div>
      </main>
    );
  }
  return (
    <main className="flex-1 bg-sky">
      <div className="page-container py-6 lg:py-10">
        <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[32rem_minmax(0,1fr)] lg:gap-16">
          {children}
          <div className="mx-auto w-full max-w-lg lg:pt-8">{aside}</div>
        </div>
      </div>
    </main>
  );
}
