"use client";

import type { ReactNode } from "react";
import { useOpenConsole } from "../hooks/use-open-console";
import { ConsoleView } from "../views/console-view";

/** Menu around a page that everyone may read. It is the menu of the reader's role. */
export function OpenConsole({ children }: { children: ReactNode }) {
  const { area, frame } = useOpenConsole();
  return (
    <ConsoleView area={area} {...frame}>
      {children}
    </ConsoleView>
  );
}
