"use client";

import { demoControls } from "@car-rentals/mock-backend";
import { DemoPanelView } from "./demo-panel-view";
import { useDemoPanel } from "./use-demo-panel";

const IS_DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export type DemoPanelProps = {
  /** Reload the data on screen, e.g. by refreshing all queries. Keep this function stable. */
  onDataChange: () => void;
};

function EnabledDemoPanel({ onDataChange }: DemoPanelProps) {
  return <DemoPanelView panel={useDemoPanel(demoControls, onDataChange)} />;
}

/** Shows nothing unless NEXT_PUBLIC_DEMO_MODE is "true". */
export function DemoPanel(props: DemoPanelProps) {
  return IS_DEMO ? <EnabledDemoPanel {...props} /> : null;
}
