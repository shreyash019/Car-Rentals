"use client";

import type { ReactNode } from "react";
import { useLoginGate } from "../hooks/use-login-gate";
import { LoginNeededView } from "../views/login-needed-view";

/** Shows its children only to people who are logged in. The backend checks this again. */
export function RequireLogin({ skeleton, children }: { skeleton: ReactNode; children: ReactNode }) {
  const { status, ...links } = useLoginGate();
  if (status === "LOADING") return skeleton;
  if (status === "LOGIN_NEEDED") return <LoginNeededView {...links} />;
  return children;
}
