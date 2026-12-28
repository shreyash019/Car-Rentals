"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useOnScreen } from "../lib/use-on-screen";

export type LoadOnViewProps = {
  /** As high as the content, so the page doesn't jump. Put `aria-hidden` on a skeleton: nothing is loading yet. */
  placeholder: ReactNode;
  /** Not rendered before someone comes close, so its data isn't loaded either. */
  children: ReactNode;
};

/** Content far down a page. It loads shortly before someone scrolls to it, and then stays. */
export function LoadOnView({ placeholder, children }: LoadOnViewProps) {
  const { ref, isOnScreen } = useOnScreen<HTMLDivElement>({ margin: "400px", once: true });
  const [usesKeyboard, setUsesKeyboard] = useState(false);
  const isLoaded = isOnScreen || usesKeyboard;

  // Tab jumps to the next link. Without its content, this part would have none and would be left out.
  useEffect(() => {
    if (isLoaded) return;
    const onKeyDown = (event: KeyboardEvent) => event.key === "Tab" && setUsesKeyboard(true);
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isLoaded]);

  return isLoaded ? children : <div ref={ref}>{placeholder}</div>;
}
