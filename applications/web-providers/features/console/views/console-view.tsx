import type { ReactNode } from "react";
import Link from "next/link";
import {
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

export function ConsoleView({ sections, currentHref, user, onLogout, children }: ConsoleFrame & { children: ReactNode }) {
  return (
    <ConsoleLayout
      sections={sections}
      currentHref={currentHref}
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
                {sections.length > 0 && <MenuItem href="/settings">Settings</MenuItem>}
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
