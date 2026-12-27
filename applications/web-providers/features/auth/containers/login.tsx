"use client";

import { DEMO_LOGIN } from "@car-rentals/demo-panel";
import { AlreadyLoggedInView } from "@car-rentals/web-kit/views";
import { useLogin } from "../hooks/use-login";
import { LoginView } from "../views/login-view";

/** The sample partner and driver of the demo. */
const SAMPLES = DEMO_LOGIN && {
  partner: { email: "partner1@example.com", password: DEMO_LOGIN.password },
  driver: { email: "arjun@example.com", password: DEMO_LOGIN.password },
};

export function Login() {
  const { loggedInAs, continueHref, ...login } = useLogin(SAMPLES);
  if (loggedInAs) return <AlreadyLoggedInView name={loggedInAs} continueHref={continueHref} />;
  return <LoginView {...login} samplePassword={DEMO_LOGIN?.password} />;
}
