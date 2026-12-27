import { usePathname, useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { toUserError } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { ACCOUNT_ITEMS, NOTIFICATIONS_HREF, useNotifications } from "@/features/account";
import { useLoginLinks, useSession, useSetSession } from "@/features/auth";
import { useCurrentTrip } from "@/features/trip";
import { services } from "@/lib/services";
import { NAV_ITEMS } from "./nav-items";

const CUSTOMER_ITEMS = [{ href: "/bookings", label: "Your bookings" }, ...ACCOUNT_ITEMS];

export function useSiteHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading } = useSession();
  const setSession = useSetSession();
  const notifications = useNotifications();
  const newCount = notifications.status === "READY" ? notifications.data.filter((n) => n.isNew).length : 0;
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
    newCount,
    accountItems:
      user?.role === "CUSTOMER"
        ? CUSTOMER_ITEMS.map((item) => (item.href === NOTIFICATIONS_HREF && newCount > 0 ? { ...item, label: `${item.label} (${newCount} new)` } : item))
        : [],
    onLogout: () => logout.mutate(),
  };
}
