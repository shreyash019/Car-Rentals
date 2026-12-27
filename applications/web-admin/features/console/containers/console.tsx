"use client";

import type { ReactNode } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { FIRST_FRAME, useConsole } from "../hooks/use-console";
import { ConsoleView, LoginNeededView, OtherPagesView, WrongAccountView } from "../views/console-view";

/** Menu around the pages of admins and centre staff. Their content loads only for the right role. */
export function Console({ children }: { children: ReactNode }) {
  const { gate, frame, isLoggingOut } = useConsole();
  return (
    <ConsoleView {...frame}>
      {gate.status === "LOADING" && <PanelSkeleton panels={2} />}
      {gate.status === "LOGIN_NEEDED" && <LoginNeededView loginHref={gate.loginHref} />}
      {gate.status === "OTHER_PAGES" && <OtherPagesView {...gate} />}
      {gate.status === "WRONG_ACCOUNT" && <WrongAccountView {...gate} onLogout={frame.onLogout} isLoggingOut={isLoggingOut} />}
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
