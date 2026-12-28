"use client";

import { IS_DEMO } from "@car-rentals/demo-panel";
import { LoadError } from "@car-rentals/web-kit/views";
import { SectionSkeleton } from "@/components/section-skeleton";
import { usePreferences } from "../hooks/use-preferences";
import { PreferencesView } from "../views/preferences-view";

export function Preferences() {
  const preferences = usePreferences();
  if (preferences.status === "LOADING") return <SectionSkeleton />;
  if (preferences.status === "ERROR") return <LoadError title="We couldn't load your choices" {...preferences} />;
  return <PreferencesView {...preferences} isDemo={IS_DEMO} />;
}
