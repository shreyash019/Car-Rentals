import type { ReactNode } from "react";

type PageMainProps = {
  /** Leave it out when the content brings its own main heading. */
  title?: string;
  /** One short sentence below the title. */
  intro?: ReactNode;
  children: ReactNode;
};

/** Frame of a normal page: the title on a band of color, and the content below it. */
export function PageMain({ title, intro, children }: PageMainProps) {
  return (
    <main className="flex flex-1 flex-col">
      {title && (
        <div className="tone-sky print:bg-transparent">
          <div className="page-container flex flex-col gap-1 py-6">
            <h1 className="text-h2">{title}</h1>
            {intro && <p>{intro}</p>}
          </div>
        </div>
      )}
      <div className="page-container flex flex-1 flex-col gap-6 py-6 lg:py-8">{children}</div>
    </main>
  );
}
