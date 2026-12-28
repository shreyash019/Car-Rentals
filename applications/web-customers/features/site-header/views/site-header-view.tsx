import Link from "next/link";
import {
  AppHeader,
  BRAND,
  Badge,
  Drawer,
  DropdownMenu,
  Logo,
  MenuIcon,
  MenuItem,
  MenuSection,
  SideNav,
  Skeleton,
  ThemeToggle,
  TriggerButton,
  ZoneLink,
  buttonVariants,
} from "@car-rentals/ui";

export type SiteHeaderViewProps = {
  items: { href: string; label: string }[];
  currentHref: string;
  user: { name: string; firstName: string; roleLabel: string } | null;
  isLoading: boolean;
  loginHref: string;
  /** A trip the customer still has to follow or pay for. */
  tripLink?: { href: string; label: string };
  /** Messages that weren't read yet. */
  newCount?: number;
  accountItems: { href: string; label: string }[];
  onLogout: () => void;
};

export function SiteHeaderView({ items, currentHref, user, isLoading, loginHref, tripLink, newCount = 0, accountItems, onLogout }: SiteHeaderViewProps) {
  return (
    <AppHeader
      sticky
      navAlign="start"
      className="print:hidden"
      brand={
        <Link href="/" className="shrink-0 rounded-control" aria-label={`${BRAND.name} home`}>
          <Logo />
        </Link>
      }
      classNames={{ nav: "ms-4 hidden gap-1 self-stretch lg:flex", actions: "gap-2" }}
      nav={items.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={href === currentHref ? "page" : undefined}
          className="flex items-center self-stretch border-y-2 border-transparent px-3 font-medium hover:text-link aria-[current=page]:border-b-primary aria-[current=page]:text-link"
        >
          {label}
        </Link>
      ))}
      actions={
        <>
          {isLoading ? (
            <Skeleton className="h-8 w-20" />
          ) : user ? (
            <DropdownMenu
              label="Your account"
              trigger={
                <TriggerButton variant="outline" size="sm" className="max-w-40">
                  <span className="truncate">{user.firstName}</span>
                  {newCount > 0 && (
                    <Badge tone="primary">
                      {newCount}
                      <span className="sr-only"> new messages</span>
                    </Badge>
                  )}
                </TriggerButton>
              }
            >
              <MenuSection title={`${user.name} · ${user.roleLabel}`}>
                {tripLink && <MenuItem href={tripLink.href}>{tripLink.label}</MenuItem>}
                {accountItems.map(({ href, label }) => (
                  <MenuItem key={href} href={href}>
                    {label}
                  </MenuItem>
                ))}
                <MenuItem onAction={onLogout}>Log out</MenuItem>
              </MenuSection>
            </DropdownMenu>
          ) : (
            <Link href={loginHref} className={buttonVariants({ size: "sm" })}>
              Log in
            </Link>
          )}
          <Drawer
            title="Menu"
            trigger={
              <TriggerButton variant="ghost" size="icon" aria-label="Open menu" className="lg:hidden">
                <MenuIcon className="size-5" />
              </TriggerButton>
            }
          >
            {({ close }) => (
              <div className="flex flex-col gap-6">
                <SideNav sections={[{ items }]} currentHref={currentHref} onNavigate={close} />
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
                  <ZoneLink zone="providers" href="/" className="link text-small">
                    For partners
                  </ZoneLink>
                  <ThemeToggle />
                </div>
              </div>
            )}
          </Drawer>
        </>
      }
    />
  );
}
