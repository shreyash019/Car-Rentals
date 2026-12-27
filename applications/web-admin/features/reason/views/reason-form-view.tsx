import { Alert, Button, Textarea } from "@car-rentals/ui";
import type { ReasonFormState } from "../hooks/use-reason-form";

export type ReasonTexts = {
  /** Opens the form, e.g. "Block". */
  openLabel: string;
  /** Does it. */
  submitLabel: string;
  /** Who reads the reason, and what happens. */
  note: string;
};

export function ReasonFormView({ openLabel, submitLabel, note, isOpen, onOpen, onCancel, formRef, field, error, formError, isBusy, onSubmit }: ReasonFormState & ReasonTexts) {
  if (!isOpen) {
    return (
      <Button variant="outline" onClick={onOpen} className="w-full sm:w-auto sm:self-start">
        {openLabel}
      </Button>
    );
  }
  return (
    <form ref={formRef} aria-label={openLabel} noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      {formError && <Alert tone="danger">{formError}</Alert>}
      <Textarea {...field} label="Reason" hint={note} rows={3} error={error} autoFocus required />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="danger" loading={isBusy} className="w-full sm:w-auto">
          {submitLabel}
        </Button>
        <Button variant="ghost" onClick={onCancel} disabled={isBusy} className="w-full sm:w-auto">
          Go back
        </Button>
      </div>
    </form>
  );
}
