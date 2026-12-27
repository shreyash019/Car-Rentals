"use client";

import { ListSkeleton, LoadError } from "@car-rentals/web-kit/views";
import { ListFrameView } from "@/features/list";
import { useMoneyList, type MoneyListName } from "../hooks/use-money-list";
import { MoneyTableView } from "../views/money-table-view";

const TEXTS = {
  payments: { label: "Payments", searchHint: "Customer or booking", empty: { title: "Nobody has paid yet", description: "Payments appear here at once." } },
  deposits: { label: "Deposits", searchHint: "Customer, car or booking", empty: { title: "There are no deposits yet", description: "Every self-drive booking has one." } },
};

export function MoneyList({ name }: { name: MoneyListName }) {
  const list = useMoneyList(name);
  if (list.status === "LOADING") return <ListSkeleton />;
  if (list.status === "ERROR") return <LoadError title="We couldn't load this list" {...list} />;
  return (
    <ListFrameView {...TEXTS[name]} {...list.frame}>
      <MoneyTableView caption={TEXTS[name].label} rows={list.items} />
    </ListFrameView>
  );
}
