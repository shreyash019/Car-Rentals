"use client"; // DataTable takes functions, and the server can't send those to the browser.

import Link from "next/link";
import { DataTable } from "@car-rentals/ui";

type Row = { id: string; cab: string; hourly: string; selfDrive: string };

const ROWS: Row[] = [
  { id: "Driver", cab: "Ours", hourly: "Ours", selfDrive: "You" },
  { id: "Length", cab: "One trip", hourly: "1 hour to 30 days", selfDrive: "From 1 day" },
  { id: "You pay", cab: "After the ride", hourly: "When you book", selfDrive: "When you book" },
  { id: "Deposit", cab: "None", hourly: "None", selfDrive: "Yes, shown before you pay" },
  { id: "Fuel", cab: "No extra cost", hourly: "No extra cost", selfDrive: "You pay" },
  { id: "Licence", cab: "Not needed", hourly: "Not needed", selfDrive: "Needed before you book" },
  { id: "Free to cancel", cab: "Until the start", hourly: "Until the start", selfDrive: "Until you collect it" },
];

export function ServiceTable() {
  return (
    <div className="flex flex-col gap-4">
      <h3>Which one fits?</h3>
      <DataTable
        caption="Cab, hourly and self-drive compared"
        data={ROWS}
        getRowId={(row) => row.id}
        columns={[
          { id: "topic", header: <span className="sr-only">Topic</span>, accessor: "id", className: "font-medium", width: "22%" },
          { id: "cab", header: "Cab", accessor: "cab" },
          { id: "hourly", header: "Hourly", accessor: "hourly" },
          { id: "selfDrive", header: "Self-drive", accessor: "selfDrive" },
        ]}
        classNames={{ thead: "bg-primary-subtle text-primary-subtle-foreground", th: "px-2 sm:px-4", td: "px-2 text-caption sm:px-4 sm:text-small" }}
      />
      <p>
        <Link href="/pricing" className="link">
          See all prices
        </Link>
      </p>
    </div>
  );
}
