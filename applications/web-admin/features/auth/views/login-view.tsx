import { ZoneLink } from "@car-rentals/ui";
import { AuthCard, LoginFormView, SampleLoginNote } from "@car-rentals/web-kit/views";
import type { LoginState } from "../hooks/use-login";

type LoginViewProps = Omit<LoginState, "loggedInAs" | "continueHref"> & { samplePassword?: string };

export function LoginView({ samplePassword, onUseSample, ...form }: LoginViewProps) {
  return (
    <AuthCard
      title="Admin log in"
      intro="For the people who run the service, and for centre staff."
      demoNote={samplePassword && <SampleLoginNote password={samplePassword} onUseSample={onUseSample} />}
      footer={
        // The same account works on every site.
        <ZoneLink zone="customers" href="/forgot-password" className="link">
          Forgot your password?
        </ZoneLink>
      }
    >
      <LoginFormView {...form} />
    </AuthCard>
  );
}
