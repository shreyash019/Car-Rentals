import Link from "next/link";
import { Button, OtpInput, buttonVariants } from "@car-rentals/ui";
import type { VerifyState } from "../hooks/use-verify";
import { AuthCard } from "./auth-card";

type VerifyViewProps = VerifyState & {
  /** The code that works in the demo. */
  sampleCode?: string;
};

export function VerifyView({
  sampleCode,
  hasCode,
  code,
  codeError,
  onCodeChange,
  isBusy,
  onSubmit,
  isResending,
  onResend,
  registerHref,
}: VerifyViewProps) {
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
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        <OtpInput label="Code" value={code} onChange={onCodeChange} error={codeError} required className="mx-auto w-fit" />
        <Button type="submit" variant="highlight" fullWidth loading={isBusy}>
          Finish sign-up
        </Button>
        <Button variant="ghost" fullWidth onClick={onResend} loading={isResending} disabled={isBusy}>
          Send a new code
        </Button>
      </form>
    </AuthCard>
  );
}
