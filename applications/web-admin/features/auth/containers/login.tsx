"use client";

import { DEMO_LOGIN } from "@car-rentals/demo-panel";
import { AlreadyLoggedInView } from "@car-rentals/web-kit/views";
import { useLogin } from "../hooks/use-login";
import { LoginView } from "../views/login-view";

/** The sample admin of the demo. */
const SAMPLE = DEMO_LOGIN && { email: "admin@example.com", password: DEMO_LOGIN.password };

export function Login() {
  const { loggedInAs, continueHref, ...login } = useLogin(SAMPLE);
  if (loggedInAs) return <AlreadyLoggedInView name={loggedInAs} continueHref={continueHref} />;
  return <LoginView {...login} samplePassword={DEMO_LOGIN?.password} />;
}
