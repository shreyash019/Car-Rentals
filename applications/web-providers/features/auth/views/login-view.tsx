import Link from "next/link";
import { ZoneLink } from "@car-rentals/ui";
import { AuthCard, LoginFormView, SampleLoginNote } from "@car-rentals/web-kit/views";
import type { LoginState } from "../hooks/use-login";

type LoginViewProps = Omit<LoginState, "loggedInAs" | "continueHref"> & { samplePassword?: string };

export function LoginView({ isForDrivers, samplePassword, onUseSample, ...form }: LoginViewProps) {
  return (
    <AuthCard
      title={isForDrivers ? "Driver log in" : "Partner log in"}
      intro={isForDrivers && "Your partner creates your account with your email."}
      demoNote={samplePassword && <SampleLoginNote password={samplePassword} onUseSample={onUseSample} />}
      footer={
        <>
          {isForDrivers ? (
            <Link href="/login" className="link">
              Partner log in
            </Link>
          ) : (
            <>
              <Link href="/onboarding" className="link">
                Become a partner
              </Link>
              <Link href="/login?next=%2Fdriver" className="link">
                Driver log in
              </Link>
            </>
          )}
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
