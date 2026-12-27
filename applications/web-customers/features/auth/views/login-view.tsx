import Link from "next/link";
import { Alert, Button, Input } from "@car-rentals/ui";
import type { LoginState } from "../hooks/use-login";
import { AuthCard } from "./auth-card";
import { PasswordField } from "./password-field";

type LoginViewProps = Omit<LoginState, "loggedInAs" | "continueHref"> & {
  sample?: { email: string; password: string };
};

export function LoginView({
  sample,
  fields,
  errors,
  formError,
  isBusy,
  isPasswordVisible,
  onTogglePassword,
  onSubmit,
  onUseSample,
  registerHref,
  forgotPasswordHref,
}: LoginViewProps) {
  return (
    <AuthCard
      title="Log in"
      demoNote={
        sample && (
          <>
            <p>
              Every sample account uses the password <strong className="font-mono">{sample.password}</strong>. Please don&apos;t type a
              real one.
            </p>
            <Button size="sm" variant="outline" className="mt-2" onClick={onUseSample}>
              Fill in a sample login
            </Button>
          </>
        )
      }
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
      {/* method="post" keeps the password out of the URL if JavaScript hasn't loaded. */}
      <form method="post" noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {formError && <Alert tone="danger">{formError}</Alert>}
        <Input {...fields.email} label="Email" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email} required />
        <PasswordField
          label="Password"
          field={fields.password}
          error={errors.password}
          autoComplete="current-password"
          isVisible={isPasswordVisible}
          onToggle={onTogglePassword}
        />
        <Button type="submit" variant="highlight" fullWidth loading={isBusy}>
          Log in
        </Button>
      </form>
    </AuthCard>
  );
}
