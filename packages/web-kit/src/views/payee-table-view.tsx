"use client";

import type { PayeeView } from "@car-rentals/core";
import { DataTable, Price } from "@car-rentals/ui";

/** The columns only fit on a phone with less space between them. */
const CELLS = { th: "px-2 sm:px-4", td: "px-2 sm:px-4 break-words" };

/** Who gets money every week, and what is still open. `who`: e.g. "Driver". */
export function PayeeTableView({ caption, who, payees }: { caption: string; who: string; payees: PayeeView[] }) {
  return (
    <DataTable
      caption={caption}
      classNames={CELLS}
      data={payees}
      getRowId={(payee) => payee.id}
      columns={[
        { id: "name", header: who, width: "34%", accessor: "name" },
        {
          id: "owed",
          header: "To pay",
          width: "33%",
          align: "right",
          cell: ({ owed, payDate }) => (
            <>
              <Price amount={owed} size="sm" />
              <span className="block text-small text-muted-foreground">{payDate ? `Due on ${payDate}` : "Nothing due"}</span>
            </>
          ),
        },
        { id: "paid", header: "Paid so far", width: "33%", align: "right", cell: ({ paid }) => <Price amount={paid} size="sm" /> },
      ]}
    />
  );
}
