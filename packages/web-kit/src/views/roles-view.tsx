"use client";

import type { RolesView as Roles } from "@car-rentals/core";
import { Badge, Card, DataTable } from "@car-rentals/ui";

/** The columns only fit on a phone with less space between them. */
const CELLS = { th: "px-2 sm:px-4", td: "px-2 sm:px-4 align-top break-words" };

/** What each role does, and who starts and finishes the work. */
export function RolesView({ roles, tasks }: Roles) {
  return (
    <>
      <section aria-labelledby="roles" className="flex flex-col gap-4">
        <h2 id="roles">The roles</h2>
        <ul className="grid gap-4 md:grid-cols-2">
          {roles.map(({ title, isReader, duties }) => (
            <Card key={title} as="li" padding="sm" className={isReader ? "gap-2 border-primary" : "gap-2"}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3>{title}</h3>
                {isReader && <Badge tone="info">This is you</Badge>}
              </div>
              <ul className="flex list-disc flex-col gap-1 ps-5">
                {duties.map((duty) => (
                  <li key={duty}>{duty}</li>
                ))}
              </ul>
            </Card>
          ))}
        </ul>
      </section>
      <section aria-labelledby="tasks" className="flex flex-col gap-4">
        <h2 id="tasks">From start to finish</h2>
        <DataTable
          caption="Who starts and who finishes"
          classNames={CELLS}
          data={tasks}
          getRowId={(task) => task.what}
          columns={[
            { id: "what", header: "What", width: "28%", accessor: "what", className: "font-medium" },
            { id: "first", header: "First", width: "40%", accessor: "first" },
            { id: "then", header: "Then", width: "32%", accessor: "then" },
          ]}
        />
      </section>
    </>
  );
}
