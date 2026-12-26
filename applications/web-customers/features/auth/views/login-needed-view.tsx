import Link from "next/link";
import { EmptyState, buttonVariants } from "@car-rentals/ui";

export function LoginNeededView({ loginHref, registerHref }: { loginHref: string; registerHref: string }) {
  return (
    <EmptyState
      icon={false}
      title="Log in to see this page"
      description="It belongs to a customer's account. We bring you back here after you log in."
      action={
        <>
          <Link href={loginHref} className={buttonVariants()}>
            Log in
          </Link>
          <Link href={registerHref} className={buttonVariants({ variant: "outline" })}>
            Create an account
          </Link>
        </>
      }
    />
  );
}
