import type { UseFormRegisterReturn } from "react-hook-form";
import { Input } from "@car-rentals/ui";

type PasswordFieldProps = {
  label: string;
  field: UseFormRegisterReturn;
  error?: string;
  hint?: string;
  autoComplete: "current-password" | "new-password";
  isVisible: boolean;
  /** Leave it out when another field already has the button. */
  onToggle?: () => void;
};

export function PasswordField({ label, field, error, hint, autoComplete, isVisible, onToggle }: PasswordFieldProps) {
  return (
    <Input
      {...field}
      label={label}
      type={isVisible ? "text" : "password"}
      autoComplete={autoComplete}
      hint={hint}
      error={error}
      required
      endIcon={
        onToggle && (
          <button type="button" onClick={onToggle} aria-pressed={isVisible} className="link rounded-control py-1 text-small">
            {isVisible ? "Hide" : "Show"}
            <span className="sr-only"> password</span>
          </button>
        )
      }
      classNames={onToggle && { control: "[--field-pe:4rem]" }}
    />
  );
}
