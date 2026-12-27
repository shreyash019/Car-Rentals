import Link from "next/link";
import type { AdminCentreView } from "@car-rentals/core";
import { Alert, Button, Card, EmptyState, Input } from "@car-rentals/ui";
import { PhoneFields } from "@car-rentals/web-kit/views";
import type { CentreFormState } from "../hooks/use-centres";

export function CentreListView({ centres }: { centres: AdminCentreView[] }) {
  if (centres.length === 0) return <EmptyState title="There are no centres yet" description="Self-drive cars are collected and returned at a centre." />;
  return (
    <ul className="grid gap-gutter md:grid-cols-2">
      {centres.map(({ id, name, address, phone, hours }) => (
        <Card key={id} as="li" interactive className="gap-2">
          <h2 className="text-h4">
            <Link href={`/centres/${id}`} className="after:absolute after:inset-0">
              {name}
            </Link>
          </h2>
          <p>{address}</p>
          <p className="text-small text-muted-foreground">
            {hours}
            <br />
            {phone}
          </p>
        </Card>
      ))}
    </ul>
  );
}

export function CentreFormView({ title, formRef, countryCodes, fields, errors, formError, isBusy, canSave, onSubmit }: CentreFormState & { title: string }) {
  return (
    <Card as="section" aria-labelledby="centre" className="max-w-2xl">
      <h2 id="centre" className="text-h3">
        {title}
      </h2>
      <form ref={formRef} aria-labelledby="centre" noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {formError && <Alert tone="danger">{formError}</Alert>}
        <Input {...fields.name} label="Name" error={errors.name} required />
        <Input {...fields.address} label="Address" error={errors.address} required />
        <PhoneFields countryCodes={countryCodes} fields={fields} error={errors.phone} hint="Customers call this number." />
        <div className="grid grid-cols-2 items-start gap-4">
          <Input {...fields.opensAt} label="Opens at" type="time" error={errors.opensAt} required />
          <Input {...fields.closesAt} label="Closes at" type="time" error={errors.closesAt} required />
        </div>
        <p className="text-small text-muted-foreground">
          The hours are the same every day. 00:00 to 23:59 means open 24 hours. Bookings that exist keep their times.
        </p>
        <Button type="submit" loading={isBusy} disabled={!canSave} className="w-full sm:w-auto sm:self-start">
          Save changes
        </Button>
      </form>
    </Card>
  );
}
