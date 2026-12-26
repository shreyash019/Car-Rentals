"use client";

import { DEMO_LOGIN } from "@car-rentals/demo-panel";
import { useForgotPassword } from "../hooks/use-forgot-password";
import { ForgotPasswordView } from "../views/forgot-password-view";

export function ForgotPassword() {
  return <ForgotPasswordView {...useForgotPassword()} sample={DEMO_LOGIN} />;
}
