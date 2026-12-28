import type { ComponentProps, ReactNode, RefObject } from "react";
import { Button, SearchIcon, Skeleton, cn } from "@car-rentals/ui";

/** The form reacts to its own width: two columns only where two dates fit next to each other. A field can keep the whole row with WIDE_FIELD. */
const FIELDS = "grid grid-cols-2 items-start gap-4 *:col-span-2 @xl:*:col-span-1";
export const WIDE_FIELD = "@xl:col-span-2!";
const SUBMIT = "w-full @2xl:w-auto @2xl:self-start";

/** "row": all fields in one line where there is room for it, and the button too on wide screens. */
export type SearchFormLayout = "stack" | "row";
const ROW = {
  form: "@5xl:flex-row @5xl:gap-4",
  fields: "@5xl:flex-1 @4xl:*:col-span-1!",
  // As high as the fields, and below their labels.
  submit: "@5xl:mt-6.5 @5xl:h-10.5",
};
/** Widths in one line, by the number of fields. */
const ROW_COLUMNS: Record<number, string> = {
  3: "@4xl:grid-cols-[4fr_5fr_5fr]",
  4: "@4xl:grid-cols-[8fr_10fr_5fr_7fr]",
};

type SearchFormFrameProps = {
  /** Read by screen readers. */
  label: string;
  submitLabel: string;
  formRef: RefObject<HTMLFormElement | null>;
  onSubmit: ComponentProps<"form">["onSubmit"];
  layout?: SearchFormLayout;
  /** How many fields the form has, for the widths in one line. */
  fields?: number;
  children: ReactNode;
};

export function SearchFormFrame({ label, submitLabel, formRef, onSubmit, layout, fields = 3, children }: SearchFormFrameProps) {
  return (
    <form ref={formRef} aria-label={label} noValidate onSubmit={onSubmit} className="@container">
      <div className={cn("flex flex-col gap-6", layout === "row" && ROW.form)}>
        <div className={cn(FIELDS, layout === "row" && [ROW.fields, ROW_COLUMNS[fields]])}>{children}</div>
        <Button type="submit" size="lg" className={cn("fx-press fx-shine-hover", SUBMIT, layout === "row" && ROW.submit)}>
          <SearchIcon className="size-5" />
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

/** `fields`: how many fields the form has. */
export function SearchFormSkeleton({ fields, layout }: { fields: number; layout?: SearchFormLayout }) {
  return (
    <div role="status" className="@container">
      <span className="sr-only">Loading…</span>
      <div className={cn("flex flex-col gap-6", layout === "row" && ROW.form)}>
        <div className={cn(FIELDS, layout === "row" && [ROW.fields, ROW_COLUMNS[fields]])}>
          {Array.from({ length: fields }, (_, i) => (
            <div key={i} className="flex flex-col gap-1.5">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-10.5" />
            </div>
          ))}
        </div>
        <Skeleton className={cn("h-12 @2xl:w-40", layout === "row" && ROW.submit)} />
      </div>
    </div>
  );
}
