import Link from "next/link";
import { Button, EmptyState, ZoneLink, buttonVariants } from "@car-rentals/ui";

type WrongAccountViewProps = {
  needed: "partner" | "driver";
  name: string;
  roleLabel: string;
  /** Their own pages in this app. */
  homeHref?: string;
  isLoggingOut: boolean;
  onLogout: () => void;
};

export function WrongAccountView({ needed, name, roleLabel, homeHref, isLoggingOut, onLogout }: WrongAccountViewProps) {
  const link = buttonVariants({ variant: "outline" });
  return (
    <>
      <h1>This page is for {needed}s</h1>
      <EmptyState
        icon={false}
        title={`You're logged in as ${name}`}
        description={`This account is for the role "${roleLabel}". Log out first, then use a ${needed} account.`}
        action={
          <>
            <Button onClick={onLogout} loading={isLoggingOut}>
              Log out
            </Button>
            {homeHref ? (
              <Link href={homeHref} className={link}>
                Go to your pages
              </Link>
            ) : (
              <ZoneLink zone="customers" href="/" className={link}>
                Go to the customer site
              </ZoneLink>
            )}
          </>
        }
      />
    </>
  );
}
