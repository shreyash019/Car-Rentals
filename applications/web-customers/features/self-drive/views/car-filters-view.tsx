import Link from "next/link";
import { Button, Drawer, RadioGroup, TriggerButton } from "@car-rentals/ui";
import type { CarsState } from "../hooks/use-cars";

type CarFiltersViewProps = Pick<CarsState, "filters" | "activeCount" | "noFiltersHref"> & {
  /** Different for the column and the drawer: radio buttons with the same name are one group on the whole page. */
  idPrefix: string;
};

export function CarFiltersView({ filters, activeCount, noFiltersHref, idPrefix }: CarFiltersViewProps) {
  return (
    <div className="flex flex-col gap-6">
      {filters.map(({ name, label, options, value, onChange }) => (
        <RadioGroup key={name} name={`${idPrefix}-${name}`} label={label} options={options} value={value} onValueChange={onChange} classNames={{ options: "gap-2" }} />
      ))}
      {activeCount > 0 && (
        <Link href={noFiltersHref} scroll={false} className="link self-start text-small">
          Remove all filters
        </Link>
      )}
    </div>
  );
}

/** Button and drawer for smaller screens. */
export function CarFiltersDrawer({ total, ...filters }: Omit<CarFiltersViewProps, "idPrefix"> & Pick<CarsState, "total">) {
  return (
    <Drawer
      title="Filters"
      side="left"
      trigger={
        <TriggerButton variant="outline" className="shrink-0 lg:hidden">
          Filters{filters.activeCount > 0 && ` (${filters.activeCount})`}
        </TriggerButton>
      }
      footer={({ close }) => (
        <Button fullWidth size="lg" onClick={close}>
          Show {total} {total === 1 ? "car" : "cars"}
        </Button>
      )}
    >
      <CarFiltersView {...filters} idPrefix="drawer" />
    </Drawer>
  );
}
