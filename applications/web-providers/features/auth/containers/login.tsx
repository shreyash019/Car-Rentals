"use client";

import { useMovedLogin } from "@car-rentals/web-kit";
import { MovedLoginView } from "@car-rentals/web-kit/views";

/** For old links. The one login is on the customer site. */
export function Login() {
  return <MovedLoginView href={useMovedLogin("providers")} />;
}
