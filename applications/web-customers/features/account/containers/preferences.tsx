"use client";

import { IS_DEMO } from "@car-rentals/demo-panel";
import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { usePreferences } from "../hooks/use-preferences";
import { PreferencesView } from "../views/preferences-view";

export function Preferences() {
  const preferences = usePreferences();
  if (preferences.status === "LOADING") return <PanelSkeleton />;
  if (preferences.status === "ERROR") return <LoadError title="We couldn't load your choices" {...preferences} />;
  return <PreferencesView {...preferences} isDemo={IS_DEMO} />;
}
