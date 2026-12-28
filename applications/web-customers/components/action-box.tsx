import type { ReactNode } from "react";
import { Skeleton } from "@car-rentals/ui";

/** Keeps a control above the button bar on phones when it gets the focus. */
const ABOVE_BAR = "max-lg:[&_:is(a,button,input)]:scroll-mb-32";

type ActionLayoutProps = {
  /** An `ActionBox`. */
  box: ReactNode;
  children: ReactNode;
  /** Less important content. On phones it comes after the box. */
  more?: ReactNode;
};

/** Phones: one column. Large screens: the box is on the right, next to all the content. */
export function ActionLayout({ box, children, more }: ActionLayoutProps) {
  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[auto_1fr] lg:gap-x-10">
      <div className={`flex min-w-0 flex-col gap-6 ${ABOVE_BAR}`}>{children}</div>
      {box}
      {more && <div className={`flex min-w-0 flex-col gap-6 ${ABOVE_BAR}`}>{more}</div>}
    </div>
  );
}

type ActionBoxProps = {
  title: string;
  /** Next to the title, e.g. a price. */
  aside?: ReactNode;
  children: ReactNode;
  /** Main button. On phones it stays at the bottom of the screen. */
  action?: ReactNode;
};

/**
 * Price and main button of a page.
 * Large screens: one box that stays visible while the page scrolls.
 * Phones: the section itself has no box ("contents"), so its button can stick to the bottom of the whole page.
 */
export function ActionBox({ title, aside, children, action }: ActionBoxProps) {
  return (
    <section
      aria-labelledby="action-box"
      className="max-lg:contents lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:flex lg:max-h-[calc(100dvh-6rem)] lg:flex-col lg:self-start lg:overflow-y-auto lg:rounded-card lg:border lg:border-border lg:bg-surface lg:shadow-card"
    >
      <div className={`flex flex-col gap-4 max-lg:rounded-card max-lg:border max-lg:border-border max-lg:bg-surface max-lg:p-4 lg:p-6 ${ABOVE_BAR}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 id="action-box" className="text-h4">
            {title}
          </h2>
          {aside}
        </div>
        {children}
      </div>
      {action && (
        <div className="sticky bottom-0 z-10 flex flex-col gap-3 border-t border-border bg-background px-gutter py-4 max-lg:order-last max-lg:-mx-gutter lg:bg-surface lg:px-6">
          {action}
        </div>
      )}
    </section>
  );
}

export function ActionLayoutSkeleton({ children }: { children?: ReactNode }) {
  return (
    <div role="status">
      <span className="sr-only">Loading…</span>
      <ActionLayout box={<Skeleton className="h-80 rounded-card" />}>
        {children ?? (
          <>
            <Skeleton className="h-16 w-60" />
            <Skeleton />
            <Skeleton />
            <Skeleton />
            <Skeleton className="w-2/3" />
          </>
        )}
      </ActionLayout>
    </div>
  );
}
