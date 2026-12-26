import type { ComponentProps, ReactNode, RefObject } from "react";
import { Button, Card, SearchIcon, Skeleton } from "@car-rentals/ui";

const FIELDS = "grid items-start gap-4 sm:grid-cols-2";

type SearchFormFrameProps = {
  /** Read by screen readers. */
  label: string;
  submitLabel: string;
  formRef: RefObject<HTMLFormElement | null>;
  onSubmit: ComponentProps<"form">["onSubmit"];
  children: ReactNode;
};

export function SearchFormFrame({ label, submitLabel, formRef, onSubmit, children }: SearchFormFrameProps) {
  return (
    <form ref={formRef} aria-label={label} noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <div className={FIELDS}>{children}</div>
      <Button type="submit" size="lg" className="w-full sm:w-auto sm:self-start">
        <SearchIcon className="size-5" />
        {submitLabel}
      </Button>
    </form>
  );
}

/** `fields`: how many fields the form has. */
export function SearchFormSkeleton({ fields }: { fields: number }) {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Loading…</span>
      <div className={FIELDS}>
        {Array.from({ length: fields }, (_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className="w-24" />
            <Skeleton className="h-10" />
          </div>
        ))}
      </div>
      <Skeleton className="h-12 sm:w-40" />
    </div>
  );
}

/** Box around a search form on a results page. */
export function SearchCard({ children }: { children: ReactNode }) {
  return <Card className="max-w-4xl">{children}</Card>;
}
