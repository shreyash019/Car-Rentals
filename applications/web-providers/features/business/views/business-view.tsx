import { Alert, Button, Card, Input } from "@car-rentals/ui";
import { FactList, PhoneFields } from "@car-rentals/web-kit/views";
import type { BusinessState } from "../hooks/use-business";

export function BusinessFactsView({ facts, onChange }: Pick<BusinessState, "facts" | "onChange">) {
  return (
    <Card as="section" aria-labelledby="business">
      <h2 id="business" className="text-h3">
        Business details
      </h2>
      <FactList facts={facts} />
      {onChange ? (
        <Button variant="outline" onClick={onChange} className="w-full sm:w-auto sm:self-start">
          Change details
        </Button>
      ) : (
        <p className="text-small text-muted-foreground">You can change this again when the check is finished.</p>
      )}
    </Card>
  );
}

export function BusinessFormView({ isNameFixed, countryCodes, fields, errors, formError, submitLabel, isBusy, onSubmit, onCancel }: BusinessState["form"]) {
  return (
    <Card as="section" aria-labelledby="business">
      <h2 id="business" className="text-h3">
        Business details
      </h2>
      <form aria-labelledby="business" noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {formError && <Alert tone="danger">{formError}</Alert>}
        <Input
          {...fields.name}
          label="Name of the business"
          autoComplete="organization"
          hint={isNameFixed ? "We checked this name, so it can't change." : "As in your registration."}
          readOnly={isNameFixed}
          error={errors.name}
          required
        />
        <Input {...fields.contactName} label="Contact person" autoComplete="name" error={errors.contactName} required />
        <PhoneFields countryCodes={countryCodes} fields={fields} error={errors.phone} hint="We call this number if there is a problem." />
        <Input {...fields.address} label="Address" autoComplete="street-address" error={errors.address} required />
        <div className="flex flex-wrap gap-3">
          <Button type="submit" loading={isBusy} className="w-full sm:w-auto">
            {submitLabel}
          </Button>
          {onCancel && (
            <Button variant="ghost" onClick={onCancel} disabled={isBusy} className="w-full sm:w-auto">
              Cancel
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}
