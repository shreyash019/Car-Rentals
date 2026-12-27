"use client";

import { ListSkeleton, LoadError } from "@car-rentals/web-kit/views";
import { SearchFormView } from "@/features/list";
import { useDeskList } from "../hooks/use-desk-list";
import { DeskListView } from "../views/desk-list-view";

export function DeskList() {
  const { search, list, clearHref } = useDeskList();
  return (
    <>
      <div className="max-w-xl">
        <SearchFormView hint="Customer, phone, plate or booking" {...search} />
      </div>
      {list.status === "LOADING" && <ListSkeleton />}
      {list.status === "ERROR" && <LoadError title="We couldn't load the work of today" {...list} />}
      {list.status === "READY" && <DeskListView sections={list.data} clearHref={clearHref} />}
    </>
  );
}
