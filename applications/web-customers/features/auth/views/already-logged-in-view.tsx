import { Button, ZoneLink, buttonVariants } from "@car-rentals/ui";
import { AuthCard } from "@car-rentals/web-kit/views";
import type { LoggedInState } from "../hooks/use-logged-in";

export function AlreadyLoggedInView({ name, roleLabel, continueHref, needsOtherAccount, isLoggingOut, onUseOtherAccount }: LoggedInState) {
  return (
    <AuthCard
      title="You're logged in"
      intro={`You're using the site as ${name} (${roleLabel}). ${needsOtherAccount ? "The page you asked for needs another account." : ""}`}
    >
      <div className="flex flex-col gap-3">
        {/* It can be a page of another app. */}
        <ZoneLink zone="customers" href={continueHref} className={buttonVariants({ fullWidth: true })}>
          Continue as {name}
        </ZoneLink>
        <Button variant="outline" fullWidth onClick={onUseOtherAccount} loading={isLoggingOut}>
          Use another account
        </Button>
      </div>
    </AuthCard>
  );
}
