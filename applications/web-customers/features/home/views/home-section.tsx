import type { ReactNode } from "react";
import { cn } from "@car-rentals/ui";

type HomeSectionProps = {
  id: string;
  title: string;
  intro?: ReactNode;
  /** Classes for a band of color behind it. */
  band?: string;
  children: ReactNode;
};

/** One part of the home page. Its content moves up into place while the page scrolls. */
export function HomeSection({ id, title, intro, band, children }: HomeSectionProps) {
  return (
    <section aria-labelledby={id} className={cn(band)}>
      <div className="page-container section flex flex-col gap-6 lg:gap-8">
        <div className="max-w-2xl">
          <h2 id={id}>{title}</h2>
          {intro && <p className="mt-1 text-body-lg">{intro}</p>}
        </div>
        <div className="fx-scroll-rise">{children}</div>
      </div>
    </section>
  );
}
