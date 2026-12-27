"use client";

import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { CheckPanel } from "@/features/checks";
import { useDriverAccount } from "../hooks/use-driver-account";
import { DriverFactsView } from "../views/driver-facts-view";

export function DriverDocuments() {
  const account = useDriverAccount();
  if (account.status === "LOADING") return <PanelSkeleton />;
  if (account.status === "ERROR") return <LoadError title="We couldn't load your licence" {...account} />;
  return (
    <div className="flex max-w-2xl flex-col gap-gutter">
      <CheckPanel check={account.data.check} sentBy="driver" />
      <DriverFactsView facts={account.data.facts} />
    </div>
  );
}
