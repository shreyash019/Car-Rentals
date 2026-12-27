import { Alert, Button, Card, Input } from "@car-rentals/ui";
import { PhoneFields } from "@car-rentals/web-kit/views";
import type { ProfileState } from "../hooks/use-profile";

export function ProfileView({ email, countryCodes, fields, errors, formError, isBusy, canSave, onSubmit }: Omit<ProfileState, "status">) {
  return (
    <Card className="max-w-2xl">
      <form aria-label="Your profile" noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {formError && <Alert tone="danger">{formError}</Alert>}
        <Input {...fields.name} label="Full name" autoComplete="name" error={errors.name} required />
        <Input label="Email" type="email" value={email} hint="You log in with this address. It can't be changed yet." readOnly />
        <PhoneFields countryCodes={countryCodes} fields={fields} error={errors.phone} hint="Your driver calls this number." />
        <Button type="submit" loading={isBusy} disabled={!canSave} className="w-full sm:w-auto sm:self-start">
          Save changes
        </Button>
      </form>
    </Card>
  );
}
