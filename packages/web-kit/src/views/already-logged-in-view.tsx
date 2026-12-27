import Link from "next/link";
import { buttonVariants } from "@car-rentals/ui";
import { AuthCard } from "./auth-card";

export function AlreadyLoggedInView({ name, continueHref }: { name: string; continueHref: string }) {
  return (
    <AuthCard title="You're logged in" intro={`You're using the site as ${name}. To change account, log out in the menu first.`}>
      <Link href={continueHref} className={buttonVariants({ fullWidth: true })}>
        Continue
      </Link>
    </AuthCard>
  );
}
