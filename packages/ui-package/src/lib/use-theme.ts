"use client";

import { useSyncExternalStore } from "react";
import { APP_THEME, type Theme } from "./theme";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

const readTheme = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

/** The theme on the screen now. Only for things that CSS can't style, such as a street map. */
export const useTheme = (): Theme => useSyncExternalStore(subscribe, readTheme, () => APP_THEME);
