"use client";

import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { CheckPanel } from "@/features/checks";
import { useAccount } from "../hooks/use-account";
import { usePaperOverview } from "../hooks/use-paper-overview";
import { PaperOverviewView } from "../views/paper-overview-view";

/** Papers of the business, and what is missing for cars and drivers. */
export function Documents() {
  const account = useAccount();
  const overview = usePaperOverview();
  if (account.status === "LOADING") return <PanelSkeleton />;
  if (account.status === "ERROR") return <LoadError title="We couldn't load your papers" {...account} />;
  return (
    <div className="flex max-w-3xl flex-col gap-gutter">
      <CheckPanel check={account.data.check} />
      {overview.status === "LOADING" && <PanelSkeleton />}
      {overview.status === "ERROR" && <LoadError title="We couldn't load the papers of your cars and drivers" {...overview} />}
      {overview.status === "READY" && <PaperOverviewView groups={overview.groups} />}
    </div>
  );
}
