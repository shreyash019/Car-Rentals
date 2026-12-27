"use client";

import { DEMO_LOGIN } from "@car-rentals/demo-panel";
import { AlreadyLoggedInView } from "@car-rentals/web-kit/views";
import { useLogin } from "../hooks/use-login";
import { LoginView } from "../views/login-view";

export function Login() {
  const { loggedInAs, continueHref, ...login } = useLogin(DEMO_LOGIN);
  if (loggedInAs) return <AlreadyLoggedInView name={loggedInAs} continueHref={continueHref} />;
  return <LoginView {...login} sample={DEMO_LOGIN} />;
}
