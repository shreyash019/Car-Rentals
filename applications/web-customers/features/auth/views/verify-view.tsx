import Link from "next/link";
import { buttonVariants } from "@car-rentals/ui";
import { AuthCard, CodeFormView } from "@car-rentals/web-kit/views";
import type { VerifyState } from "../hooks/use-verify";

type VerifyViewProps = VerifyState & {
  /** The code that works in the demo. */
  sampleCode?: string;
};

export function VerifyView({ sampleCode, hasCode, form, registerHref }: VerifyViewProps) {
  if (!hasCode) {
    return (
      <AuthCard title="Nothing to check" intro="This link isn't complete. Sign up again to get a new code.">
        <Link href={registerHref} className={buttonVariants({ fullWidth: true })}>
          Go to sign up
        </Link>
      </AuthCard>
    );
  }
  return (
    <AuthCard
      title="Check your email"
      intro="We sent you a 6-digit code. It works for 10 minutes."
      demoNote={
        sampleCode && (
          <>
            No email was sent. Use the code <strong className="font-mono">{sampleCode}</strong>.
          </>
        )
      }
    >
      <CodeFormView {...form} submitLabel="Finish sign-up" />
    </AuthCard>
  );
}
