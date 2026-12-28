import type { ReactNode } from "react";
import Link from "next/link";
import {
  BRAND,
  Badge,
  ConsoleLayout,
  EmptyState,
  Logo,
  ThemeToggle,
  ZoneLink,
  buttonVariants,
} from "@car-rentals/ui";
import { AccountMenuView, ConsoleFooterView } from "@car-rentals/web-kit/views";
import type { ConsoleFrame } from "../hooks/use-console";

const AREAS = {
  partners: { color: "partner", badge: "Partners", smallScreenNav: "menu" },
  drivers: { color: "driver", badge: "Drivers", smallScreenNav: "bottom" },
} as const;

type ConsoleViewProps = ConsoleFrame & { area: keyof typeof AREAS; children: ReactNode };

export function ConsoleView({ area, sections, currentHref, user, accountItems, onLogout, children }: ConsoleViewProps) {
  const { color, badge, smallScreenNav } = AREAS[area];
  return (
    <ConsoleLayout
      area={color}
      sections={sections}
      currentHref={currentHref}
      smallScreenNav={smallScreenNav}
      brand={
        <Link href="/" className="shrink-0 rounded-control" aria-label={`${BRAND.name} home`}>
          <Logo variant="compact" />
        </Link>
      }
      badge={
        <Badge tone="area">{badge}</Badge>
      }
      actions={
        <>
          <ThemeToggle />
          {user && <AccountMenuView user={user} items={accountItems} onLogout={onLogout} />}
        </>
      }
      footer={<ConsoleFooterView />}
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
            <ZoneLink zone="customers" href={loginHref} className={buttonVariants()}>
              Log in
            </ZoneLink>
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
          <ZoneLink zone="customers" href={loginHref} className={buttonVariants()}>
            Log in
          </ZoneLink>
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
