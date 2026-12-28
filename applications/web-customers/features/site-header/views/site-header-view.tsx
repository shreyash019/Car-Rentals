import Link from "next/link";
import {
  AppHeader,
  BRAND,
  CabIcon,
  ClockIcon,
  Drawer,
  KeyIcon,
  Logo,
  MenuIcon,
  SideNav,
  Skeleton,
  ThemeToggle,
  TriggerButton,
  ZoneLink,
  buttonVariants,
} from "@car-rentals/ui";
import { AccountMenuView, type AccountMenuItem } from "@car-rentals/web-kit/views";

/** The same icons as in the search on the home page. */
const ICONS = { "/cab": CabIcon, "/hourly": ClockIcon, "/self-drive": KeyIcon };
const toIcon = (href: string) => {
  const Icon = Object.entries(ICONS).find(([path]) => path === href)?.[1];
  return Icon && <Icon className="size-5 transition-transform duration-200 group-hover:translate-x-1" />;
};

type NavLink = { href: string; label: string };

export type SiteHeaderViewProps = {
  /** `travel` is shown with icons, `logins` only in the menu of small screens. */
  nav: { travel: NavLink[]; logins: NavLink[] };
  currentHref: string;
  user: { name: string; firstName: string; roleLabel: string } | null;
  isLoading: boolean;
  loginHref: string;
  /** Messages that weren't read yet. */
  newCount?: number;
  accountItems: AccountMenuItem[];
  onLogout: () => void;
};

export function SiteHeaderView({ nav, currentHref, user, isLoading, loginHref, newCount, accountItems, onLogout }: SiteHeaderViewProps) {
  return (
    <AppHeader
      sticky
      variant="bar"
      navAlign="start"
      className="print:hidden"
      brand={
        <Link href="/" className="shrink-0 rounded-control" aria-label={`${BRAND.name} home`}>
          <Logo />
        </Link>
      }
      classNames={{ nav: "ms-4 hidden gap-1 self-stretch lg:flex", actions: "gap-2" }}
      nav={nav.travel.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={href === currentHref ? "page" : undefined}
          className="group flex items-center gap-2 self-stretch border-y-2 border-transparent px-3 font-medium hover:border-b-primary/50 aria-[current=page]:border-b-primary aria-[current=page]:text-link"
        >
          {toIcon(href)}
          {label}
        </Link>
      ))}
      actions={
        <>
          <ZoneLink zone="providers" href="/" className="fx-underline me-2 hidden text-small font-medium lg:inline">
            List your cars
          </ZoneLink>
          <ThemeToggle className="hidden lg:inline-flex" />
          {isLoading ? (
            <Skeleton className="h-8 w-20" />
          ) : user ? (
            <AccountMenuView user={user} items={accountItems} newCount={newCount} onLogout={onLogout} />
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
                <SideNav
                  sections={[
                    { title: "Travel", items: nav.travel.map((item) => ({ ...item, icon: toIcon(item.href) })) },
                    ...(user || isLoading ? [] : [{ title: "Partners and drivers", items: nav.logins }]),
                  ]}
                  currentHref={currentHref}
                  onNavigate={close}
                />
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
                  <ZoneLink zone="providers" href="/" className="link text-small">
                    List your cars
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
