"use client";

import type { ReactNode } from "react";
import { LoadError, PanelSkeleton } from "@car-rentals/web-kit/views";
import { WrongAccount } from "@/features/auth";
import { NAV_SECTIONS } from "../hooks/nav-sections";
import { useConsole } from "../hooks/use-console";
import { ConsoleView, LoginNeededView, SignUpNeededView } from "../views/console-view";

/** Menu around the pages of a partner. Their content loads only for a partner who has finished the sign-up. */
export function Console({ children }: { children: ReactNode }) {
  const { gate, frame } = useConsole();
  return (
    <ConsoleView area="partners" {...frame}>
      {gate.status === "LOADING" && <PanelSkeleton panels={2} />}
      {gate.status === "ERROR" && <LoadError title="We couldn't load your business" {...gate} />}
      {gate.status === "LOGIN_NEEDED" && <LoginNeededView loginHref={gate.loginHref} />}
      {gate.status === "WRONG_ACCOUNT" && <WrongAccount pagesFor="partners" />}
      {gate.status === "SIGN_UP_NEEDED" && <SignUpNeededView />}
      {gate.status === "OPEN" && children}
    </ConsoleView>
  );
}

/** The same frame before the address and the user are known. */
export function ConsoleFallback() {
  return (
    <ConsoleView area="partners" sections={NAV_SECTIONS} currentHref="" user={null} accountItems={[]} onLogout={() => {}}>
      <PanelSkeleton panels={2} />
    </ConsoleView>
  );
}
