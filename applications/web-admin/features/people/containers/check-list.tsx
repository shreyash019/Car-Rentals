"use client";

import { ListSkeleton, LoadError } from "@car-rentals/web-kit/views";
import { ListFrameView } from "@/features/list";
import { useCheckList } from "../hooks/use-people";
import { CheckTableView } from "../views/people-table-view";

const EMPTY = { title: "Everything is checked", description: "New papers from partners, drivers and customers appear here." };

export function CheckList() {
  const list = useCheckList();
  if (list.status === "LOADING") return <ListSkeleton />;
  if (list.status === "ERROR") return <LoadError title="We couldn't load the checks" {...list} />;
  return (
    <ListFrameView label="Checks" searchHint="Name, plate or email" empty={EMPTY} {...list.frame}>
      <CheckTableView checks={list.items} />
    </ListFrameView>
  );
}
