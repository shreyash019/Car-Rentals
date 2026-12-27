import { Alert, Button, Card, Input } from "@car-rentals/ui";
import type { RatesFormState } from "../hooks/use-rates";

export function RatesView({ formRef, groups, fields, errors, formError, isBusy, canSave, onSubmit }: RatesFormState) {
  return (
    <form ref={formRef} aria-label="Prices" noValidate onSubmit={onSubmit} className="flex max-w-4xl flex-col gap-gutter">
      <Alert title="Only for new prices">A price that a customer has already seen or booked doesn&apos;t change. Partners set the daily price of their self-drive cars.</Alert>
      <div className="grid items-start gap-gutter xl:grid-cols-2">
        {groups.map(({ id, title, rows }) => (
          <Card key={id} as="section" aria-labelledby={id}>
            <h2 id={id} className="text-h3">
              {title}
            </h2>
            {rows.map((row) => (
              <fieldset key={row.id} className="grid grid-cols-2 gap-x-4 gap-y-2">
                <legend className="mb-2 font-medium">{row.label}</legend>
                {row.fields.map(({ label, field, error }) => (
                  <Input key={field.name} {...field} label={label} inputMode="decimal" startIcon="₹" error={error} />
                ))}
              </fieldset>
            ))}
          </Card>
        ))}
      </div>
      <Card as="section" aria-labelledby="deposit">
        <h2 id="deposit" className="text-h3">
          Deposit, fees and tax
        </h2>
        <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Input {...fields.deposit} label="Self-drive deposit" inputMode="decimal" startIcon="₹" error={errors.deposit} />
          <Input {...fields.depositKept} label="Always kept from it" inputMode="decimal" endIcon="%" error={errors.depositKept} />
          <Input {...fields.lateFee} label="Late return, per day" hint="For each day that has started." inputMode="decimal" startIcon="₹" error={errors.lateFee} />
          <Input {...fields.fuelFee} label="Missing fuel" hint="For each eighth of a tank." inputMode="decimal" startIcon="₹" error={errors.fuelFee} />
          <Input {...fields.tax} label="Tax" inputMode="decimal" endIcon="%" error={errors.tax} />
        </div>
      </Card>
      {formError && <Alert tone="danger">{formError}</Alert>}
      <Button type="submit" size="lg" loading={isBusy} disabled={!canSave} className="w-full sm:w-auto sm:self-start">
        Save prices
      </Button>
    </form>
  );
}
