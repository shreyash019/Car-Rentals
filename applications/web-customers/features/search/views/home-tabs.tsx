import { CabIcon, ClockIcon, KeyIcon, Skeleton } from "@car-rentals/ui";
import { SearchFormSkeleton } from "./search-form-frame";

const MODES = {
  cab: { label: "Cab", Icon: CabIcon },
  hourly: { label: "Hourly", Icon: ClockIcon },
  "self-drive": { label: "Self-drive", Icon: KeyIcon },
} as const;

export const HOME_TAB_CLASSES = {
  list: "gap-2 bg-transparent p-0",
  tab: "h-16 flex-col gap-1 rounded-control border border-border bg-surface aria-selected:border-primary aria-selected:bg-primary-subtle aria-selected:text-primary-subtle-foreground aria-selected:shadow-none",
  panel: "pt-5",
};

export function HomeTabLabel({ mode }: { mode: keyof typeof MODES }) {
  const { label, Icon } = MODES[mode];
  return (
    <>
      <Icon className="size-6" />
      {label}
    </>
  );
}

export function HomeSearchSkeleton() {
  return (
    <div>
      <div className="grid grid-cols-3 gap-2 pb-5">
        {Object.keys(MODES).map((mode) => (
          <Skeleton key={mode} className="h-16" />
        ))}
      </div>
      <SearchFormSkeleton fields={2} />
    </div>
  );
}
