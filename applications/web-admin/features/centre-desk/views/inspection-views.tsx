import { Alert, Button, Input, PriceBreakdown, RadioGroup, Textarea } from "@car-rentals/ui";
import type { InspectionFormState, InspectionResult } from "../hooks/use-inspection";

export function InspectionFormView({ formRef, damage, hasDamage, fields, errors, formError, isBusy, onSubmit }: InspectionFormState) {
  return (
    <form ref={formRef} aria-label="Inspection" noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <RadioGroup
        label="Is there new damage?"
        name={damage.name}
        options={damage.options}
        value={damage.value}
        onValueChange={damage.onChange}
        error={damage.error}
        variant="card"
        orientation="grid"
        required
      />
      {hasDamage && (
        <>
          <Input {...fields.amount} label="Cost of the damage" inputMode="decimal" startIcon="₹" error={errors.amount} required className="sm:max-w-60" />
          <Textarea {...fields.description} label="What is damaged?" hint="The customer reads this next to the amount." rows={3} error={errors.description} required />
        </>
      )}
      {formError && <Alert tone="danger">{formError}</Alert>}
      <Button type="submit" size="lg" loading={isBusy} className="w-full sm:w-auto sm:self-start">
        See what the customer gets back
      </Button>
    </form>
  );
}

export function InspectionResultView({ headingRef, lines, total, totalLabel, limitNote, error, isBusy, onFinish, onChange }: InspectionResult) {
  return (
    <div className="flex flex-col gap-4">
      <h3 ref={headingRef} tabIndex={-1} className="text-h4">
        Check the result
      </h3>
      <PriceBreakdown lines={lines} total={total} totalLabel={totalLabel} />
      {limitNote && <Alert title="More than the deposit">{limitNote}</Alert>}
      <p>You can&apos;t change this after you finish. The refund starts right away.</p>
      {error && <Alert tone="danger">{error}</Alert>}
      <div className="flex flex-wrap gap-3">
        <Button size="lg" onClick={onFinish} loading={isBusy} className="w-full sm:w-auto">
          Finish the inspection
        </Button>
        <Button size="lg" variant="ghost" onClick={onChange} disabled={isBusy} className="w-full sm:w-auto">
          Go back and change it
        </Button>
      </div>
    </div>
  );
}
