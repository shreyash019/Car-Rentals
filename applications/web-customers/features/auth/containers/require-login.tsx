"use client";

import type { ReactNode } from "react";
import { MessagePage } from "@/components/map-page";
import { useLoginGate } from "../hooks/use-login-gate";
import { LoginNeededView } from "../views/login-needed-view";

type RequireLoginProps = {
  skeleton: ReactNode;
  children: ReactNode;
  /** Page heading. Only for pages where `children` bring their own heading and page frame. */
  title?: string;
};

/** Shows its children only to people who are logged in. The backend checks this again. */
export function RequireLogin({ skeleton, children, title }: RequireLoginProps) {
  const { status, ...links } = useLoginGate();
  if (status === "LOADING") return skeleton;
  if (status === "LOGIN_NEEDED") {
    const message = <LoginNeededView {...links} />;
    return title ? <MessagePage title={title}>{message}</MessagePage> : message;
  }
  return children;
}
