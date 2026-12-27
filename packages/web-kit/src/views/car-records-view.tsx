import type { CarRecordView } from "@car-rentals/core";
import { FactList } from "./fact-list";

/** What the centre wrote down when a self-drive car changed hands. Nothing is shown before the handover. */
export function CarRecordsView({ records }: { records: CarRecordView[] }) {
  return records.map(({ id, title, facts }) => (
    <section key={id} aria-labelledby={id} className="flex flex-col gap-3 border-t border-border pt-4">
      <h3 id={id} className="text-h4">
        {title}
      </h3>
      <FactList facts={facts} />
    </section>
  ));
}
