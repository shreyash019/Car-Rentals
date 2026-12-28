import type { OfferView } from "@car-rentals/core";
import { CarIllustration, Price, RadioGroup, Skeleton } from "@car-rentals/ui";

type CarTypePickerProps = {
  offers: OfferView[];
  /** Id of the chosen car type. */
  value?: string;
  onChoose: (type: string) => void;
  disabled?: boolean;
};

/** One row for each car type, with its total. */
export function CarTypePicker({ offers, value, onChoose, disabled }: CarTypePickerProps) {
  return (
    <RadioGroup
      name="car-type"
      label="Car type"
      variant="card"
      value={value}
      onValueChange={onChoose}
      disabled={disabled}
      options={offers.map((offer) => ({ value: offer.id, label: <CarTypeRow {...offer} /> }))}
      renderOption={({ label }) => label}
      classNames={{
        legend: "sr-only",
        options: "gap-2",
        option: "relative p-3 has-checked:ring-1 has-checked:ring-primary",
        // The frame shows what is chosen.
        input: "sr-only",
      }}
    />
  );
}

function CarTypeRow({ id, title, detail, price }: OfferView) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-3">
      <CarIllustration type={id} className="w-20 shrink-0" />
      <span className="grid min-w-0 flex-1">
        <span className="text-body font-medium">{title}</span>{" "}
        {detail && <span className="text-muted-foreground">{detail}</span>}
      </span>{" "}
      <Price amount={price.total} size="sm" className="shrink-0" />
    </span>
  );
}

export function CarTypePickerSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-2">
      <span className="sr-only">Loading…</span>
      <Skeleton className="mb-1 h-5 w-48" />
      {["a", "b", "c", "d"].map((id) => (
        <Skeleton key={id} className="h-17.5 rounded-card" />
      ))}
    </div>
  );
}
