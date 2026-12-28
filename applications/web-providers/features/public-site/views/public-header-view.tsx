import Link from "next/link";
import { AppHeader, BRAND, Badge, Logo, Skeleton, ThemeToggle, ZoneLink, buttonVariants } from "@car-rentals/ui";
import { AccountMenuView } from "@car-rentals/web-kit/views";
import type { PublicHeaderState } from "../hooks/use-public-header";

export function PublicHeaderView({ user, isLoading, accountItems, onLogout }: PublicHeaderState) {
  return (
    <AppHeader
      sticky
      area="partner"
      brand={
        <Link href="/" className="shrink-0 rounded-control" aria-label={`${BRAND.name} home`}>
          <Logo />
        </Link>
      }
      badge={
        <Badge tone="area" className="hidden sm:inline-flex">
          Partners
        </Badge>
      }
      actions={
        <>
          <ZoneLink zone="customers" href="/" className="link hidden text-small sm:inline">
            Customer site
          </ZoneLink>
          <ThemeToggle />
          {isLoading ? (
            <Skeleton className="h-8 w-20" />
          ) : user ? (
            <AccountMenuView user={user} items={accountItems} onLogout={onLogout} />
          ) : (
            <ZoneLink zone="customers" href="/login?next=%2Fproviders%2Fdashboard" className={buttonVariants({ size: "sm" })}>
              Log in
            </ZoneLink>
          )}
        </>
      }
    />
  );
}
