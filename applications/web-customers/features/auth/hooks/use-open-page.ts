import { useRouter } from "next/navigation";
import type { SessionUserView } from "@car-rentals/core";
import { site, toPageAfterLogin, toPageRole } from "@car-rentals/web-kit";

/** Opens the right page after a login or sign-up. It may be in another app. */
export function useOpenPageAfterLogin(next: string) {
  const router = useRouter();
  return (user: SessionUserView) => {
    const href = toPageAfterLogin(user.role, next);
    if (toPageRole(href) === "CUSTOMER") router.replace(href);
    else site.replace(href);
  };
}
