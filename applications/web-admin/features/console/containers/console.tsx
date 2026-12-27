"use client";

import type { ReactNode } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { NAV_SECTIONS } from "../hooks/nav-sections";
import { useConsole } from "../hooks/use-console";
import { CentreStaffView, ConsoleView, LoginNeededView, WrongAccountView } from "../views/console-view";

/** Menu around the admin pages. Their content loads only for an admin. */
export function Console({ children }: { children: ReactNode }) {
  const { gate, frame, isLoggingOut } = useConsole();
  return (
    <ConsoleView {...frame}>
      {gate.status === "LOADING" && <PanelSkeleton panels={2} />}
      {gate.status === "LOGIN_NEEDED" && <LoginNeededView loginHref={gate.loginHref} />}
      {gate.status === "CENTRE_STAFF" && <CentreStaffView name={gate.name} />}
      {gate.status === "WRONG_ACCOUNT" && <WrongAccountView {...gate} onLogout={frame.onLogout} isLoggingOut={isLoggingOut} />}
      {gate.status === "OPEN" && children}
    </ConsoleView>
  );
}

/** The same frame before the address and the user are known. */
export function ConsoleFallback() {
  return (
    <ConsoleView sections={NAV_SECTIONS} currentHref="" user={null} onLogout={() => {}}>
      <PanelSkeleton panels={2} />
    </ConsoleView>
  );
}
