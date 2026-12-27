import Link from "next/link";
import { AppHeader, Badge, Logo, ThemeToggle, ZoneLink, buttonVariants } from "@car-rentals/ui";

export function PublicHeaderView({ isLoggedIn }: { isLoggedIn: boolean }) {
  return (
    <AppHeader
      sticky
      brand={
        <Link href="/" className="shrink-0 rounded-control" aria-label="Home">
          <Logo />
        </Link>
      }
      badge={
        <Badge tone="primary" className="hidden sm:inline-flex">
          Partners
        </Badge>
      }
      actions={
        <>
          <ZoneLink zone="customers" href="/" className="link hidden text-small sm:inline">
            Customer site
          </ZoneLink>
          <ThemeToggle />
          <Link href={isLoggedIn ? "/dashboard" : "/login"} className={buttonVariants({ size: "sm" })}>
            {isLoggedIn ? "Dashboard" : "Log in"}
          </Link>
        </>
      }
    />
  );
}
