import Link from "next/link";
import { AppHeader, BRAND, Badge, Logo, ThemeToggle, ZoneLink, buttonVariants } from "@car-rentals/ui";

/** `homeHref`: the pages of the person who is logged in. */
export function PublicHeaderView({ homeHref }: { homeHref?: string }) {
  return (
    <AppHeader
      sticky
      brand={
        <Link href="/" className="shrink-0 rounded-control" aria-label={`${BRAND.name} home`}>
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
          <Link href={homeHref ?? "/login"} className={buttonVariants({ size: "sm" })}>
            {homeHref ? "Your pages" : "Log in"}
          </Link>
        </>
      }
    />
  );
}
