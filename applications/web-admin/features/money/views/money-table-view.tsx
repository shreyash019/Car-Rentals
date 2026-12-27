import Link from "next/link";
import { Badge, DataTable, Price } from "@car-rentals/ui";
import type { MoneyRow } from "../hooks/use-money-list";

/** Three columns only fit on a phone with less space between them, and when each is as wide as its content needs. */
const CELLS = { table: "table-auto sm:table-fixed", th: "px-2 sm:px-4", td: "px-2 sm:px-4 break-words" };

export function MoneyTableView({ caption, rows }: { caption: string; rows: MoneyRow[] }) {
  return (
    <DataTable
      caption={caption}
      classNames={CELLS}
      data={rows}
      getRowId={(row) => row.id}
      columns={[
        {
          id: "booking",
          header: "Customer",
          width: "42%",
          cell: ({ customer, about, time, href }) => (
            <>
              <Link href={href} className="link">
                {customer}
              </Link>
              <span className="block text-small text-muted-foreground">
                {about}
                <br />
                {time}
              </span>
            </>
          ),
        },
        { id: "state", header: "Status", width: "30%", cell: ({ state }) => <Badge tone={state.tone}>{state.label}</Badge> },
        {
          id: "amount",
          header: "Amount",
          width: "28%",
          align: "right",
          cell: ({ amount, refunded }) => (
            <>
              <Price amount={amount} size="sm" />
              {refunded > 0 && (
                <span className="block text-small text-muted-foreground">
                  Back: <Price amount={refunded} size="sm" />
                </span>
              )}
            </>
          ),
        },
      ]}
    />
  );
}
