import Link from "next/link";
import { Badge, DataTable, EmptyState, buttonVariants } from "@car-rentals/ui";
import type { DeskSections } from "../hooks/use-desk-list";

/** As wide as the content needs on a phone, so that no word is cut. */
const CELLS = { table: "table-auto sm:table-fixed", th: "px-2 sm:px-4", td: "px-2 sm:px-4 break-words" };

export function DeskListView({ sections, clearHref }: { sections: DeskSections; clearHref: string }) {
  if (sections.length === 0) {
    return (
      <EmptyState
        size="sm"
        title="Nothing matches"
        description="Only open bookings of your centre are here. Check the spelling, or look at everything."
        action={
          <Link href={clearHref} className={buttonVariants({ variant: "outline" })}>
            Show everything
          </Link>
        }
      />
    );
  }
  return sections.map(({ id, title, empty, rows }) => (
    <section key={id} aria-labelledby={id} className="flex flex-col gap-4">
      <h2 id={id} className="text-h3">
        {title} ({rows.length})
      </h2>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">{empty}</p>
      ) : (
        <DataTable
          caption={title}
          classNames={CELLS}
          data={rows}
          getRowId={(row) => row.id}
          columns={[
            {
              id: "customer",
              header: "Customer and car",
              width: "42%",
              cell: ({ customer, car, href }) => (
                <>
                  <Link href={href} className="link">
                    {customer}
                  </Link>
                  <span className="block text-small text-muted-foreground">{car}</span>
                </>
              ),
            },
            { id: "when", header: "When", width: "32%", accessor: "when" },
            { id: "state", header: "Status", width: "26%", cell: ({ state }) => <Badge tone={state.tone}>{state.label}</Badge> },
          ]}
        />
      )}
    </section>
  ));
}
