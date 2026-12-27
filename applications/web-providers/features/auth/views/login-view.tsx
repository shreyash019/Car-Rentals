import Link from "next/link";
import { ZoneLink } from "@car-rentals/ui";
import { AuthCard, LoginFormView, SampleLoginNote } from "@car-rentals/web-kit/views";
import type { LoginState } from "../hooks/use-login";

type LoginViewProps = Omit<LoginState, "loggedInAs" | "continueHref"> & {
  sample?: { password: string };
};

export function LoginView({ sample, onUseSample, ...form }: LoginViewProps) {
  return (
    <AuthCard
      title="Partner log in"
      demoNote={sample && <SampleLoginNote password={sample.password} onUseSample={onUseSample} />}
      footer={
        <>
          <Link href="/onboarding" className="link">
            Become a partner
          </Link>
          {/* The same account works on both sites. */}
          <ZoneLink zone="customers" href="/forgot-password" className="link">
            Forgot your password?
          </ZoneLink>
        </>
      }
    >
      <LoginFormView {...form} />
    </AuthCard>
  );
}
