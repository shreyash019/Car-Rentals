"use client";

import { DEMO_LOGIN } from "@car-rentals/demo-panel";
import { useLogin } from "../hooks/use-login";
import { AlreadyLoggedInView } from "../views/already-logged-in-view";
import { LoginView } from "../views/login-view";

export function Login() {
  const { loggedInAs, continueHref, ...login } = useLogin(DEMO_LOGIN);
  if (loggedInAs) return <AlreadyLoggedInView name={loggedInAs} continueHref={continueHref} />;
  return <LoginView {...login} sample={DEMO_LOGIN} />;
}
