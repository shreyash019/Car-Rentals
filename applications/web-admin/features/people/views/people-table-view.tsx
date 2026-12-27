import Link from "next/link";
import { Badge, DataTable } from "@car-rentals/ui";
import type { CheckRow, PeopleRow } from "../hooks/use-people";

/** Three columns only fit on a phone with less space between them, and when each is as wide as its content needs. */
const CELLS = { table: "table-auto sm:table-fixed", th: "px-2 sm:px-4", td: "px-2 sm:px-4 break-words" };

type NameProps = { name: string; note: string; href?: string };
const NameView = ({ name, note, href }: NameProps) => (
  <>
    {href ? (
      <Link href={href} className="link">
        {name}
      </Link>
    ) : (
      name
    )}
    <span className="block text-small wrap-anywhere text-muted-foreground">{note}</span>
  </>
);

export function PeopleTableView({ caption, columns, rows }: { caption: string; columns: readonly [string, string]; rows: PeopleRow[] }) {
  return (
    <DataTable
      caption={caption}
      classNames={CELLS}
      data={rows}
      getRowId={(row) => row.id}
      columns={[
        { id: "name", header: columns[0], width: "42%", cell: NameView },
        { id: "detail", header: columns[1], width: "26%", accessor: "detail" },
        { id: "state", header: "Status", width: "32%", cell: ({ state }) => <Badge tone={state.tone}>{state.label}</Badge> },
      ]}
    />
  );
}

export function CheckTableView({ checks }: { checks: CheckRow[] }) {
  return (
    <DataTable
      caption="Checks"
      classNames={CELLS}
      data={checks}
      getRowId={(check) => check.id}
      columns={[
        { id: "name", header: "Who or what", width: "42%", cell: ({ name, detail, href }) => <NameView name={name} note={detail} href={href} /> },
        { id: "type", header: "Kind", width: "26%", accessor: "typeLabel" },
        { id: "sent", header: "Sent", width: "32%", accessor: "sent" },
      ]}
    />
  );
}
