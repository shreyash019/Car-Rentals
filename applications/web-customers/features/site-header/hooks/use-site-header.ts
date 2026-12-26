import { usePathname, useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { toUserError } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { useLoginLinks, useSession, useSetSession } from "@/features/auth";
import { useCurrentTrip } from "@/features/cab-booking";
import { services } from "@/lib/services";
import { NAV_ITEMS } from "./nav-items";

export function useSiteHeader() {
  const router = useRouter();
  const pathname = usePathname();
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

  return {
    items: NAV_ITEMS,
    currentHref: pathname,
    user,
    isLoading,
    loginHref: useLoginLinks().loginHref,
    tripLink: useCurrentTrip(),
    onLogout: () => logout.mutate(),
  };
}
