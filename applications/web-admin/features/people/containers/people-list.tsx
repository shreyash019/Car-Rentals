"use client";

import { ListSkeleton, LoadError } from "@car-rentals/web-kit/views";
import { ListFrameView } from "@/features/list";
import { usePeopleList, type PeopleListName } from "../hooks/use-people";
import { PeopleTableView } from "../views/people-table-view";

const TEXTS = {
  partners: { label: "Partners", columns: ["Partner", "Fleet"], searchHint: "Name, email or phone", empty: { title: "There are no partners yet", description: "They appear here as soon as they sign up." } },
  drivers: { label: "Drivers", columns: ["Driver", "Partner"], searchHint: "Name, phone or partner", empty: { title: "There are no drivers yet", description: "Partners add their drivers." } },
  cars: { label: "Cars", columns: ["Car", "Partner"], searchHint: "Name, plate or centre", empty: { title: "There are no cars yet", description: "Partners add their cars." } },
  customers: { label: "Customers", columns: ["Customer", "Bookings"], searchHint: "Name, email or phone", empty: { title: "There are no customers yet", description: "They appear here as soon as they sign up." } },
} as const;

export function PeopleList({ name }: { name: PeopleListName }) {
  const list = usePeopleList(name);
  const { label, columns, ...texts } = TEXTS[name];
  if (list.status === "LOADING") return <ListSkeleton />;
  if (list.status === "ERROR") return <LoadError title="We couldn't load this list" {...list} />;
  return (
    <ListFrameView label={label} {...texts} {...list.frame}>
      <PeopleTableView caption={label} columns={columns} rows={list.items} />
    </ListFrameView>
  );
}
