import Link from "next/link";
import { AuthCard, LoginFormView, SampleLoginNote } from "@car-rentals/web-kit/views";
import type { LoginState } from "../hooks/use-login";

type LoginViewProps = Omit<LoginState, "loggedInAs" | "continueHref"> & {
  sample?: { password: string };
};

export function LoginView({ sample, onUseSample, registerHref, forgotPasswordHref, ...form }: LoginViewProps) {
  return (
    <AuthCard
      title="Log in"
      demoNote={sample && <SampleLoginNote password={sample.password} onUseSample={onUseSample} />}
      footer={
        <>
          <Link href={registerHref} className="link">
            Create an account
          </Link>
          <Link href={forgotPasswordHref} className="link">
            Forgot your password?
          </Link>
        </>
      }
    >
      <LoginFormView {...form} />
    </AuthCard>
  );
}
