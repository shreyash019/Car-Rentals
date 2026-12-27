import { Alert, Button, Card, Input, PhoneIcon, Select } from "@car-rentals/ui";
import type { ProfileState } from "../hooks/use-profile";

export function ProfileView({ email, countryCodes, fields, errors, formError, isBusy, canSave, onSubmit }: Omit<ProfileState, "status">) {
  return (
    <Card className="max-w-2xl">
      <form aria-label="Your profile" noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {formError && <Alert tone="danger">{formError}</Alert>}
        <Input {...fields.name} label="Full name" autoComplete="name" error={errors.name} required />
        <Input label="Email" type="email" value={email} hint="You log in with this address. It can't be changed yet." readOnly />
        <div className="grid grid-cols-[6.5rem_1fr] gap-2">
          <Select {...fields.countryCode} label="Country" autoComplete="tel-country-code" options={countryCodes} required />
          <Input
            {...fields.phone}
            label="Phone number"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            startIcon={<PhoneIcon />}
            hint="Your driver calls this number."
            error={errors.phone}
            required
          />
        </div>
        <Button type="submit" loading={isBusy} disabled={!canSave} className="w-full sm:w-auto sm:self-start">
          Save changes
        </Button>
      </form>
    </Card>
  );
}
