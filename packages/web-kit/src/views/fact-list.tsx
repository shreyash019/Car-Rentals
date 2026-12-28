import type { Fact } from "@car-rentals/core";

/** Keeps "10:00 am" on one line. */
const keepTimes = (text: string) => text.replace(/ (?=[ap]m\b)/g, "\u00a0");

/** Labels and values, e.g. what was booked. */
export function FactList({ facts }: { facts: Fact[] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 sm:gap-x-6">
      {facts.map(({ label, value }) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 text-end text-balance break-words font-medium">{keepTimes(value)}</dd>
        </div>
      ))}
    </dl>
  );
}
