import type { ReactNode } from "react";
import Link from "next/link";
import {
  BRAND,
  Badge,
  Button,
  ConsoleLayout,
  DropdownMenu,
  EmptyState,
  Logo,
  MenuItem,
  MenuSection,
  ThemeToggle,
  TriggerButton,
  ZoneLink,
  buttonVariants,
} from "@car-rentals/ui";
import type { ConsoleFrame } from "../hooks/use-console";

export function ConsoleView({ sections, badge, home, currentHref, user, onLogout, children }: ConsoleFrame & { children: ReactNode }) {
  return (
    <ConsoleLayout
      sections={sections}
      currentHref={currentHref}
      brand={
        <Link href={home.href} className="shrink-0 rounded-control" aria-label={`${BRAND.name} ${home.label}`}>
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
      <h1>Admin area</h1>
      <EmptyState
        icon={false}
        title="Log in to see this page"
        description="It is only for the people who run the service. We bring you back here after you log in."
        action={
          <Link href={loginHref} className={buttonVariants()}>
            Log in
          </Link>
        }
      />
    </>
  );
}

type OtherPagesViewProps = { pagesFor: string; home: ConsoleFrame["home"] };

/** An admin on a page for centre staff, or the other way round. */
export function OtherPagesView({ pagesFor, home }: OtherPagesViewProps) {
  return (
    <>
      <h1>This page is for {pagesFor}</h1>
      <EmptyState
        icon={false}
        title="Your account can't open it"
        description="Your own pages are in the menu."
        action={
          <Link href={home.href} className={buttonVariants()}>
            Go to {home.label}
          </Link>
        }
      />
    </>
  );
}

type WrongAccountViewProps = { name: string; roleLabel: string; isLoggingOut: boolean; onLogout: () => void };

export function WrongAccountView({ name, roleLabel, isLoggingOut, onLogout }: WrongAccountViewProps) {
  return (
    <>
      <h1>This page is for admins</h1>
      <EmptyState
        icon={false}
        title={`You're logged in as ${name}`}
        description={`This account is for the role "${roleLabel}". Log out first, then use an admin account.`}
        action={
          <>
            <Button onClick={onLogout} loading={isLoggingOut}>
              Log out
            </Button>
            <ZoneLink zone="customers" href="/" className={buttonVariants({ variant: "outline" })}>
              Go to the customer site
            </ZoneLink>
          </>
        }
      />
    </>
  );
}
