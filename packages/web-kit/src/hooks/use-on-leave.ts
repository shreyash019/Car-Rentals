import { useEffectEvent, useLayoutEffect } from "react";

/**
 * Runs when someone leaves the page. Next.js keeps the last pages in memory and only hides them, so a sent form
 * would still be "sent" (and a password still typed in) when they come back.
 * See node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md.
 */
export function useOnLeave(clean: () => void) {
  const onLeave = useEffectEvent(clean);
  useLayoutEffect(() => () => onLeave(), []);
}
