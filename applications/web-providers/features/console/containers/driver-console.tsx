"use client";

import type { ReactNode } from "react";
import { PanelSkeleton } from "@car-rentals/web-kit/views";
import { WrongAccount } from "@/features/auth";
import { DRIVER_SECTIONS } from "../hooks/nav-sections";
import { useDriverConsole } from "../hooks/use-driver-console";
import { ConsoleView, DriverLoginNeededView } from "../views/console-view";

/** Menu around the pages of a driver. On a phone it is a bar at the bottom. */
export function DriverConsole({ children }: { children: ReactNode }) {
  const { gate, frame } = useDriverConsole();
  return (
    <ConsoleView area="drivers" {...frame}>
      {gate.status === "LOADING" && <PanelSkeleton />}
      {gate.status === "LOGIN_NEEDED" && <DriverLoginNeededView loginHref={gate.loginHref} />}
      {gate.status === "WRONG_ACCOUNT" && <WrongAccount pagesFor="drivers" />}
      {gate.status === "OPEN" && children}
    </ConsoleView>
  );
}

/** The same frame before the address and the user are known. */
export function DriverConsoleFallback() {
  return (
    <ConsoleView area="drivers" sections={DRIVER_SECTIONS} currentHref="" user={null} accountItems={[]} onLogout={() => {}}>
      <PanelSkeleton />
    </ConsoleView>
  );
}
