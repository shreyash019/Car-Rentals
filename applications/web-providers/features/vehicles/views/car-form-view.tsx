import { Alert, Button, Card, Input, Select } from "@car-rentals/ui";
import type { CarFormState } from "../hooks/use-car-form";

export function CarFormView({ options, hasOnlyPrice, fields, errors, formError, submitLabel, isBusy, onSubmit, onCancel }: Omit<CarFormState, "status">) {
  return (
    <Card className="max-w-2xl">
      <form aria-label="Car" noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {formError && <Alert tone="danger">{formError}</Alert>}
        {!hasOnlyPrice && (
          <>
            <Input {...fields.name} label="Make and model" placeholder="Honda City" error={errors.name} required />
            <Input {...fields.plate} label="Number plate" placeholder="XX 00 CR 0001" autoCapitalize="characters" error={errors.plate} required />
            <div className="grid gap-4 sm:grid-cols-2">
              <Select {...fields.type} label="Type" placeholder="Choose a type" options={options.types} error={errors.type} required />
              <Select {...fields.year} label="Year" placeholder="Choose a year" options={options.years} error={errors.year} required />
              <Select {...fields.seats} label="Seats" placeholder="Choose the seats" options={options.seats} error={errors.seats} required />
              <Select {...fields.transmission} label="Gearbox" placeholder="Choose a gearbox" options={options.gearboxes} error={errors.transmission} required />
              <Select {...fields.fuel} label="Fuel" placeholder="Choose a fuel" options={options.fuels} error={errors.fuel} required />
              <Select {...fields.centreId} label="Centre" placeholder="Choose a centre" options={options.centres} error={errors.centreId} required />
            </div>
          </>
        )}
        <Input
          {...fields.dailyRate}
          label="Self-drive price for one day (₹)"
          inputMode="numeric"
          placeholder="1500"
          hint={hasOnlyPrice ? "Bookings that exist keep their price." : "Without tax. Trips with a driver use the prices of the platform."}
          error={errors.dailyRate}
          required
        />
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
