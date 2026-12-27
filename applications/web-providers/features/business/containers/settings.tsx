"use client";

import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { useAccount } from "../hooks/use-account";
import { BusinessDetails } from "./business-details";

export function Settings() {
  const account = useAccount();
  if (account.status === "LOADING") return <PanelSkeleton />;
  if (account.status === "ERROR") return <LoadError title="We couldn't load your business" {...account} />;
  return (
    <div className="flex max-w-2xl flex-col gap-gutter">
      <BusinessDetails account={account.data} />
    </div>
  );
}
