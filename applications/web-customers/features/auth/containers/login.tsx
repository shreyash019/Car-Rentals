"use client";

import { DEMO_ACCOUNTS } from "@car-rentals/demo-panel";
import { AuthCardSkeleton } from "@car-rentals/web-kit/views";
import { useLogin } from "../hooks/use-login";
import { AlreadyLoggedInView } from "../views/already-logged-in-view";
import { LoginView } from "../views/login-view";

export function Login() {
  const { isLoading, loggedIn, ...login } = useLogin();
  // First find out who is here, so the form doesn't appear for someone who is logged in.
  if (isLoading) return <AuthCardSkeleton fields={2} />;
  return loggedIn ? <AlreadyLoggedInView {...loggedIn} /> : <LoginView {...login} samples={DEMO_ACCOUNTS} />;
}
