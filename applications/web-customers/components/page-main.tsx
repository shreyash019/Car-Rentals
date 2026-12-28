import type { ReactNode } from "react";

type PageMainProps = {
  /** Leave it out when the content brings its own main heading. */
  title?: string;
  /** One short sentence below the title. */
  intro?: ReactNode;
  children: ReactNode;
};

/** Frame of a normal page: a small title, and the content close to it. */
export function PageMain({ title, intro, children }: PageMainProps) {
  return (
    <main className="page-container flex flex-1 flex-col gap-6 py-6 lg:py-8">
      {title && (
        <div className="flex flex-col gap-1">
          <h1 className="text-h2">{title}</h1>
          {intro && <p className="text-muted-foreground">{intro}</p>}
        </div>
      )}
      {children}
    </main>
  );
}
