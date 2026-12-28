import { Alert, Badge, Button, Card, ConfirmDialog, EmptyState, Input, Select, TriggerButton } from "@car-rentals/ui";
import type { OfferFormState, OffersState } from "../hooks/use-offers";

export function OfferFormView({ formRef, modes, fields, errors, formError, isBusy, onSubmit }: OfferFormState) {
  return (
    <Card as="section" aria-labelledby="new-offer" className="max-w-3xl">
      <h2 id="new-offer" className="text-h3">
        New offer
      </h2>
      <Alert tone="warning" title="Not at the checkout yet">
        Customers see offers on the Offers page. They can&apos;t use the codes until a later step.
      </Alert>
      <form ref={formRef} aria-labelledby="new-offer" noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {formError && <Alert tone="danger">{formError}</Alert>}
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <Input {...fields.code} label="Code" placeholder="SUMMER15" autoComplete="off" error={errors.code} required />
          <Select {...fields.mode} label="For" options={modes} placeholder="Choose one" error={errors.mode} required />
          <Input {...fields.discount} label="Discount" inputMode="decimal" endIcon="%" error={errors.discount} required />
          <Input {...fields.maxDiscount} label="At most, for one booking" inputMode="decimal" startIcon="₹" error={errors.maxDiscount} required />
          <Input {...fields.endsOn} label="Last day" type="date" error={errors.endsOn} required />
        </div>
        <Button type="submit" loading={isBusy} className="w-full sm:w-auto sm:self-start">
          Create offer
        </Button>
      </form>
    </Card>
  );
}

export function OfferListView({ offers, onEnd }: Omit<OffersState, "status">) {
  return (
    <section aria-labelledby="offers" className="flex max-w-3xl flex-col gap-4">
      <h2 id="offers" className="text-h3">
        All offers
      </h2>
      {offers.length === 0 && <EmptyState size="sm" title="There are no offers yet" description="Create the first one above." />}
      <ul className="flex flex-col gap-4">
        {offers.map(({ id, code, title, modeLabel, details, state, canEnd }) => (
          <Card key={id} as="li" className="gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-mono text-h4 break-all">{code}</h3>
              <Badge tone={state.tone}>{state.label}</Badge>
            </div>
            <p>
              {title} · {modeLabel}
            </p>
            <p className="text-small text-muted-foreground">{details}</p>
            {canEnd && (
              <ConfirmDialog
                trigger={
                  <TriggerButton variant="outline" size="sm" className="self-start" aria-label={`End now: ${code}`}>
                    End now
                  </TriggerButton>
                }
                title={`End ${code}?`}
                description="Customers don't see it any more. You can't start it again."
                tone="danger"
                confirmLabel="End offer"
                cancelLabel="Keep it"
                onConfirm={() => onEnd(id)}
              />
            )}
          </Card>
        ))}
      </ul>
    </section>
  );
}
