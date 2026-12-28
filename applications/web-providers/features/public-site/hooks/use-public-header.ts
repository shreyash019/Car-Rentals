import { site, toStartPage } from "@car-rentals/web-kit";
import { useLogout, useSession } from "@/features/auth";

export function usePublicHeader() {
  const { user, isLoading } = useSession();
  const { onLogout } = useLogout();
  const startPage = user && toStartPage(user.role);
  return { user, isLoading, accountItems: startPage ? [{ label: startPage.label, onAction: () => site.open(startPage.href) }] : [], onLogout };
}
export type PublicHeaderState = ReturnType<typeof usePublicHeader>;
