import { usePathname, useRouter } from "next/navigation";
import { toast } from "@car-rentals/ui";
import { site, toStartPage } from "@car-rentals/web-kit";
import { ACCOUNT_ITEMS, NOTIFICATIONS_HREF, useNotifications } from "@/features/account";
import { useLoginLinks, useLogout, useSession } from "@/features/auth";
import { useCurrentTrip } from "@/features/trip";
import { NAV_ITEMS } from "./nav-items";

const CUSTOMER_ITEMS = [{ href: "/bookings", label: "Your bookings" }, ...ACCOUNT_ITEMS];

export function useSiteHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading } = useSession();
  const notifications = useNotifications();
  const newCount = notifications.status === "READY" ? notifications.data.filter((n) => n.isNew).length : 0;
  const { logOut } = useLogout();
  const tripLink = useCurrentTrip();

  function toAccountItems() {
    if (!user) return [];
    if (user.role === "CUSTOMER") {
      const items = CUSTOMER_ITEMS.map((item) => (item.href === NOTIFICATIONS_HREF && newCount > 0 ? { ...item, label: `${item.label} (${newCount} new)` } : item));
      return tripLink ? [tripLink, ...items] : items;
    }
    // Partners, drivers and the team have their own pages in another app.
    const { href, label } = toStartPage(user.role);
    return [{ label, onAction: () => site.open(href) }];
  }

  return {
    items: NAV_ITEMS,
    currentHref: pathname,
    user,
    isLoading,
    loginHref: useLoginLinks().loginHref,
    newCount,
    accountItems: toAccountItems(),
    onLogout: () =>
      logOut(() => {
        toast.success("You're logged out");
        router.push("/");
      }),
  };
}
