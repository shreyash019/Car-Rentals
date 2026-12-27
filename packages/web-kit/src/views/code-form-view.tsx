import { Button, OtpInput } from "@car-rentals/ui";
import type { CodeFormState } from "../hooks/use-code-form";

export function CodeFormView({ submitLabel, code, codeError, onCodeChange, isBusy, onSubmit, isResending, onResend }: CodeFormState & { submitLabel: string }) {
  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <OtpInput label="Code" value={code} onChange={onCodeChange} error={codeError} required className="mx-auto w-fit" />
      <Button type="submit" variant="highlight" fullWidth loading={isBusy}>
        {submitLabel}
      </Button>
      <Button variant="ghost" fullWidth onClick={onResend} loading={isResending} disabled={isBusy}>
        Send a new code
      </Button>
    </form>
  );
}
