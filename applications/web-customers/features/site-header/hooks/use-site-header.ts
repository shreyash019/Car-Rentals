import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { toUserError } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { useSession, useSetSession, withNext } from "@/features/auth";
import { services } from "@/lib/services";
import { NAV_ITEMS } from "./nav-items";

const ACCOUNT_PAGES = ["/login", "/register", "/verify", "/forgot-password"];

export function useSiteHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const { user, isLoading } = useSession();
  const setSession = useSetSession();
  const logout = useMutation({
    mutationFn: () => services.session.logout(),
    onSuccess() {
      setSession(null);
      toast.success("You're logged out");
      router.push("/");
    },
    onError: (error) => toast.error("We couldn't log you out", { description: toUserError(error).message }),
  });

  const here = ACCOUNT_PAGES.includes(pathname) ? "/" : `${pathname}${search && `?${search}`}`;

  return {
    items: NAV_ITEMS,
    currentHref: pathname,
    user,
    isLoading,
    loginHref: withNext("/login", here),
    onLogout: () => logout.mutate(),
  };
}
