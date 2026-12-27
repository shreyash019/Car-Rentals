"use client";

import { DEMO_LOGIN } from "@car-rentals/demo-panel";
import { useRegister } from "../hooks/use-register";
import { AlreadyLoggedInView } from "../views/already-logged-in-view";
import { RegisterView } from "../views/register-view";

export function Register() {
  const { loggedInAs, continueHref, ...register } = useRegister();
  if (loggedInAs) return <AlreadyLoggedInView name={loggedInAs} continueHref={continueHref} />;
  return <RegisterView {...register} isDemo={DEMO_LOGIN !== undefined} />;
}
