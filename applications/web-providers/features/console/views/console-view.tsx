import type { ReactNode } from "react";
import Link from "next/link";
import {
  BRAND,
  Badge,
  ConsoleLayout,
  DropdownMenu,
  EmptyState,
  Logo,
  MenuItem,
  MenuSection,
  ThemeToggle,
  TriggerButton,
  buttonVariants,
} from "@car-rentals/ui";
import type { ConsoleFrame } from "../hooks/use-console";

const AREAS = {
  partners: { badge: "Partners", account: { href: "/settings", label: "Settings" }, smallScreenNav: "menu" },
  drivers: { badge: "Drivers", account: { href: "/driver/documents", label: "Driving licence" }, smallScreenNav: "bottom" },
} as const;

type ConsoleViewProps = ConsoleFrame & { area: keyof typeof AREAS; children: ReactNode };

export function ConsoleView({ area, sections, currentHref, user, onLogout, children }: ConsoleViewProps) {
  const { badge, account, smallScreenNav } = AREAS[area];
  return (
    <ConsoleLayout
      sections={sections}
      currentHref={currentHref}
      smallScreenNav={smallScreenNav}
      brand={
        <Link href="/" className="shrink-0 rounded-control" aria-label={`${BRAND.name} home`}>
          <Logo />
        </Link>
      }
      badge={
        <Badge tone="primary" className="hidden sm:inline-flex">
          {badge}
        </Badge>
      }
      actions={
        <>
          <ThemeToggle />
          {user && (
            <DropdownMenu
              label="Your account"
              trigger={
                <TriggerButton variant="outline" size="sm" className="max-w-40">
                  <span className="truncate">{user.firstName}</span>
                </TriggerButton>
              }
            >
              <MenuSection title={`${user.name} · ${user.roleLabel}`}>
                {sections.length > 0 && <MenuItem href={account.href}>{account.label}</MenuItem>}
                <MenuItem onAction={onLogout}>Log out</MenuItem>
              </MenuSection>
            </DropdownMenu>
          )}
        </>
      }
      classNames={{ main: "stack" }}
    >
      {children}
    </ConsoleLayout>
  );
}

export function LoginNeededView({ loginHref }: { loginHref: string }) {
  return (
    <>
      <h1>Partner area</h1>
      <EmptyState
        icon={false}
        title="Log in to see this page"
        description="It belongs to a partner's account. We bring you back here after you log in."
        action={
          <>
            <Link href={loginHref} className={buttonVariants()}>
              Log in
            </Link>
            <Link href="/onboarding" className={buttonVariants({ variant: "outline" })}>
              Become a partner
            </Link>
          </>
        }
      />
    </>
  );
}

export function DriverLoginNeededView({ loginHref }: { loginHref: string }) {
  return (
    <>
      <h1>Driver area</h1>
      <EmptyState
        icon={false}
        title="Log in to see this page"
        description="It belongs to a driver's account. Your partner creates it for you."
        action={
          <Link href={loginHref} className={buttonVariants()}>
            Log in
          </Link>
        }
      />
    </>
  );
}

export function SignUpNeededView() {
  return (
    <>
      <h1>Almost there</h1>
      <EmptyState
        icon={false}
        title="Finish your sign-up first"
        description="We still need your business details and papers. What you already entered is saved."
        action={
          <Link href="/onboarding" className={buttonVariants()}>
            Continue
          </Link>
        }
      />
    </>
  );
}
