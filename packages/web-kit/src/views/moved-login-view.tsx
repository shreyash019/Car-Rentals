import { ZoneLink } from "@car-rentals/ui";
import { AuthCardSkeleton } from "./auth-card";

/** Seen only for a moment. The link helps if the browser doesn't go on by itself. */
export function MovedLoginView({ href }: { href: string }) {
  return (
    <div className="flex flex-col items-center gap-4">
      <AuthCardSkeleton fields={2} />
      <ZoneLink zone="customers" href={href} className="link">
        Go to the login
      </ZoneLink>
    </div>
  );
}
