import { Button, EmptyState, ZoneLink, buttonVariants } from "@car-rentals/ui";

type WrongAccountViewProps = { name: string; roleLabel: string; isLoggingOut: boolean; onLogout: () => void };

export function WrongAccountView({ name, roleLabel, isLoggingOut, onLogout }: WrongAccountViewProps) {
  return (
    <>
      <h1>This page is for partners</h1>
      <EmptyState
        icon={false}
        title={`You're logged in as ${name}`}
        description={`This account is for the role "${roleLabel}". Log out first, then use a partner account.`}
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
