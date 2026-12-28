"use client";

import type { ReactNode } from "react";
import { WrongAccountView } from "@car-rentals/web-kit/views";
import { MessagePage } from "@/components/map-page";
import { useLoginGate } from "../hooks/use-login-gate";
import { LoginNeededView } from "../views/login-needed-view";

type RequireLoginProps = {
  skeleton: ReactNode;
  children: ReactNode;
  /** Page heading. Only for pages where `children` bring their own heading and page frame. */
  title?: string;
};

/** Shows its children only to customers who are logged in. The backend checks this again. */
export function RequireLogin({ skeleton, children, title }: RequireLoginProps) {
  const gate = useLoginGate();
  if (gate.status === "LOADING") return skeleton;
  if (gate.status === "OPEN") return children;
  const message =
    gate.status === "LOGIN_NEEDED" ? <LoginNeededView {...gate} /> : <WrongAccountView pagesFor="customers" hasHeading={false} {...gate.account} />;
  return title ? <MessagePage title={title}>{message}</MessagePage> : message;
}
