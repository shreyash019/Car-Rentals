"use client";

import type { ReactNode } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { WrongAccount } from "@/features/auth";
import { FIRST_FRAME, useConsole } from "../hooks/use-console";
import { ConsoleView, LoginNeededView } from "../views/console-view";

/** Menu around the pages of admins and centre staff. Their content loads only for the right role. */
export function Console({ children }: { children: ReactNode }) {
  const { gate, frame } = useConsole();
  return (
    <ConsoleView {...frame}>
      {gate.status === "LOADING" && <PanelSkeleton panels={2} />}
      {gate.status === "LOGIN_NEEDED" && <LoginNeededView loginHref={gate.loginHref} />}
      {gate.status === "WRONG_ACCOUNT" && <WrongAccount pagesFor={gate.pagesFor} />}
      {gate.status === "OPEN" && children}
    </ConsoleView>
  );
}

/** The same frame before the address and the user are known. */
export function ConsoleFallback() {
  return (
    <ConsoleView {...FIRST_FRAME}>
      <PanelSkeleton panels={2} />
    </ConsoleView>
  );
}
