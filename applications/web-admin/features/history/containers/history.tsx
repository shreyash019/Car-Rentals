"use client";

import { ListSkeleton, LoadError } from "@car-rentals/web-kit/views";
import { ListFrameView } from "@/features/list";
import { useHistory } from "../hooks/use-history";
import { HistoryView } from "../views/history-view";

const EMPTY = { title: "Nothing has changed yet", description: "Everything that an admin does is saved here." };

export function History() {
  const list = useHistory();
  if (list.status === "LOADING") return <ListSkeleton />;
  if (list.status === "ERROR") return <LoadError title="We couldn't load the history" {...list} />;
  return (
    <ListFrameView label="History" searchHint="Name, admin or reason" empty={EMPTY} {...list.frame}>
      <HistoryView entries={list.items} />
    </ListFrameView>
  );
}
