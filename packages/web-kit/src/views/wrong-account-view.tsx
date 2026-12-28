import { Button, EmptyState, ZoneLink, buttonVariants } from "@car-rentals/ui";

type WrongAccountViewProps = {
  /** e.g. "drivers". */
  pagesFor: string;
  /** Leave the main heading out when the page already has one. */
  hasHeading?: boolean;
  name: string;
  roleLabel: string;
  startPage: { href: string; label: string };
  isLoggingOut: boolean;
  onUseOtherAccount: () => void;
};

/** For someone who is logged in, but opened a page of another role. */
export function WrongAccountView({ pagesFor, hasHeading = true, name, roleLabel, startPage, isLoggingOut, onUseOtherAccount }: WrongAccountViewProps) {
  return (
    <>
      {hasHeading && <h1>This page is for {pagesFor}</h1>}
      <EmptyState
        icon={false}
        title={`You're logged in as ${name}`}
        description={`Your account is for the role "${roleLabel}", and this page is for ${pagesFor}.`}
        action={
          <>
            {/* An address of the whole site. */}
            <ZoneLink zone="customers" href={startPage.href} className={buttonVariants()}>
              {startPage.label}
            </ZoneLink>
            <Button variant="outline" onClick={onUseOtherAccount} loading={isLoggingOut}>
              Use another account
            </Button>
          </>
        }
      />
    </>
  );
}
