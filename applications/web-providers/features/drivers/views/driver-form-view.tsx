import { Alert, Button, Card, Input } from "@car-rentals/ui";
import { PhoneFields } from "@car-rentals/web-kit/views";
import type { DriverFormState } from "../hooks/use-driver-form";

export function DriverFormView({ isNameFixed, isEmailFixed, countryCodes, fields, errors, formError, submitLabel, isBusy, onSubmit, onCancel }: DriverFormState) {
  return (
    <Card className="max-w-2xl">
      <form aria-label="Driver" noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {formError && <Alert tone="danger">{formError}</Alert>}
        <Input
          {...fields.name}
          label="Full name"
          autoComplete="off"
          hint={isNameFixed ? "We checked this name, so it can't change." : "As in the driving licence."}
          readOnly={isNameFixed}
          error={errors.name}
          required
        />
        <Input
          {...fields.email}
          label="Email"
          type="email"
          autoComplete="off"
          hint={isEmailFixed ? "The driver logs in with this address, so it can't change." : "The driver logs in with this address."}
          readOnly={isEmailFixed}
          error={errors.email}
          required
        />
        <PhoneFields countryCodes={countryCodes} fields={fields} error={errors.phone} hint="Customers call this number during a trip." isOwn={false} />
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
