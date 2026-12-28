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

export function ConsoleView({ sections, area, badge, home, currentHref, user, accountItems, onLogout, children }: ConsoleFrame & { children: ReactNode }) {
  return (
    <ConsoleLayout
      area={area}
      sections={sections}
      currentHref={currentHref}
      brand={
        <Link href={home.href} className="shrink-0 rounded-control" aria-label={`${BRAND.name} ${home.label}`}>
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
      <h1>Admin area</h1>
      <EmptyState
        icon={false}
        title="Log in to see this page"
        description="It is only for the people who run the service. We bring you back here after you log in."
        action={
          <ZoneLink zone="customers" href={loginHref} className={buttonVariants()}>
            Log in
          </ZoneLink>
        }
      />
    </>
  );
}
