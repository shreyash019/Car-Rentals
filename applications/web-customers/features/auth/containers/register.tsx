"use client";

import { DEMO_LOGIN } from "@car-rentals/demo-panel";
import { AlreadyLoggedInView } from "@car-rentals/web-kit/views";
import { useRegister } from "../hooks/use-register";
import { RegisterView } from "../views/register-view";

export function Register() {
  const { loggedInAs, continueHref, ...register } = useRegister();
  if (loggedInAs) return <AlreadyLoggedInView name={loggedInAs} continueHref={continueHref} />;
  return <RegisterView {...register} isDemo={DEMO_LOGIN !== undefined} />;
}
