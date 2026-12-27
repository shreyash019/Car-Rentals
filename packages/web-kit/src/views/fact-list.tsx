import type { Fact } from "@car-rentals/core";

/** Labels and values, e.g. what was booked. */
export function FactList({ facts }: { facts: Fact[] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 sm:gap-x-6">
      {facts.map(({ label, value }) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 text-end break-words font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
