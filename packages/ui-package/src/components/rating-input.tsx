import { useId, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { FieldError, FieldHint, useField, type FieldProps } from "./form-field";
import { StarIcon } from "./icons";

export type RatingInputProps = Omit<FieldProps, "label"> & {
  label: ReactNode;
  /** null = nothing chosen yet. */
  value: number | null;
  onChange: (value: number) => void;
  max?: number;
  disabled?: boolean;
  className?: string;
  classNames?: Partial<Record<"root" | "label" | "stars" | "star" | "hint" | "error", string>>;
};

/** Lets someone give stars, e.g. after a trip. To show a score, use Rating. */
export function RatingInput({
  label,
  value,
  onChange,
  max = 5,
  hint,
  error,
  required,
  disabled,
  className,
  classNames = {},
}: RatingInputProps) {
  const name = useId();
  const field = useField({ hint, error });
  const stars = Array.from({ length: max }, (_, i) => i + 1);

  return (
    <fieldset
      role="radiogroup"
      aria-invalid={field.invalid || undefined}
      aria-describedby={field.ariaDescribedBy}
      disabled={disabled}
      className={cn("min-w-0 disabled:opacity-50", className, classNames.root)}
    >
      <legend className={cn("mb-1 text-small font-medium", classNames.label)}>
        {label}
        {required && (
          <span aria-hidden="true" className="ms-0.5 text-danger-subtle-foreground">
            *
          </span>
        )}
      </legend>
      <div className={cn("flex items-center", classNames.stars)}>
        {stars.map((star) => (
          <label
            key={star}
            className={cn(
              "relative grid size-11 cursor-pointer place-items-center rounded-control has-disabled:cursor-not-allowed has-focus-visible:focus-halo",
              classNames.star,
            )}
          >
            <input
              type="radio"
              name={name}
              value={star}
              checked={value === star}
              onChange={() => onChange(star)}
              required={required}
              className="sr-only"
            />
            <span className="sr-only">{star === 1 ? "1 star" : `${star} stars`}</span>
            {/* The outline keeps the stars visible: gold alone is too light on white. */}
            <StarIcon
              className={cn("size-7 text-muted-foreground transition-colors", value !== null && star <= value ? "fill-rating" : "fill-transparent")}
            />
          </label>
        ))}
        {value !== null && (
          <span aria-hidden="true" className="ms-2 text-small text-muted-foreground tabular-nums">
            {value} of {max}
          </span>
        )}
      </div>
      {error ? (
        <FieldError id={field.errorId} className={classNames.error}>
          {error}
        </FieldError>
      ) : (
        hint && (
          <FieldHint id={field.hintId} className={classNames.hint}>
            {hint}
          </FieldHint>
        )
      )}
    </fieldset>
  );
}
