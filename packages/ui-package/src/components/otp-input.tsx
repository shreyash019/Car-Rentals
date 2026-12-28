import type { ChangeEvent } from "react";
import { cn } from "../lib/cn";
import { FormField, useField, type FieldProps, type FieldSlotClassNames } from "./form-field";

export type OtpInputProps = FieldProps & {
  value: string;
  /** Gets digits only. */
  onChange: (value: string) => void;
  /** Called when the last digit is entered. */
  onComplete?: (value: string) => void;
  /** Number of digits. Default 6. */
  length?: number;
  disabled?: boolean;
  name?: string;
  id?: string;
  className?: string;
  classNames?: FieldSlotClassNames & Partial<Record<"boxes" | "box", string>>;
};

/**
 * Login code or trip start code. One real input lies over the boxes, so paste,
 * phone autofill and screen readers work as in any text field.
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  length = 6,
  label,
  hint,
  error,
  required,
  disabled,
  name,
  id,
  className,
  classNames = {},
}: OtpInputProps) {
  const field = useField({ id, hint, error });

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const digits = event.target.value.replace(/\D/g, "").slice(0, length);
    if (digits === value) return;
    onChange(digits);
    if (digits.length === length) onComplete?.(digits);
  }

  return (
    <FormField
      label={label}
      hint={hint}
      error={error}
      required={required}
      controlId={field.controlId}
      hintId={field.hintId}
      errorId={field.errorId}
      className={className}
      classNames={classNames}
    >
      <div className={cn("group relative w-fit max-w-full", classNames.boxes)}>
        <input
          id={field.controlId}
          name={name}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={value}
          onChange={handleChange}
          required={required}
          disabled={disabled}
          aria-invalid={field.invalid || undefined}
          aria-describedby={field.ariaDescribedBy}
          className="absolute inset-0 z-10 size-full cursor-text text-body opacity-0 disabled:cursor-not-allowed"
        />
        <div aria-hidden="true" className="flex gap-2">
          {Array.from({ length }, (_, i) => (
            <span
              key={i}
              className={cn(
                "grid h-12 w-10 min-w-0 shrink place-items-center rounded-control border bg-surface font-mono text-h3 text-surface-foreground tabular-nums",
                error ? "border-danger" : "border-input",
                i === Math.min(value.length, length - 1) && "group-focus-within:focus-halo",
                disabled && "opacity-50",
                classNames.box,
              )}
            >
              {value[i]}
            </span>
          ))}
        </div>
      </div>
    </FormField>
  );
}
