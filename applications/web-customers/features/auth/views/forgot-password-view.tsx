import Link from "next/link";
import { Alert, Button, Input, OtpInput } from "@car-rentals/ui";
import type { ForgotPasswordState } from "../hooks/use-forgot-password";
import { AuthCard } from "./auth-card";
import { PasswordField } from "./password-field";

type ForgotPasswordViewProps = ForgotPasswordState & { sample?: { password: string; code: string } };

export function ForgotPasswordView({ sample, loginHref, emailStep, resetStep }: ForgotPasswordViewProps) {
  const footer = (
    <Link href={loginHref} className="link">
      Back to log in
    </Link>
  );

  if (!emailStep.isDone) {
    return (
      <AuthCard title="Reset password" intro="Enter your email and we'll send you a code." footer={footer}>
        <form key="email" noValidate onSubmit={emailStep.onSubmit} className="flex flex-col gap-4">
          {emailStep.formError && <Alert tone="danger">{emailStep.formError}</Alert>}
          <Input {...emailStep.field} label="Email" type="email" autoComplete="email" placeholder="you@example.com" error={emailStep.error} required />
          <Button type="submit" variant="highlight" fullWidth loading={emailStep.isBusy}>
            Send code
          </Button>
        </form>
      </AuthCard>
    );
  }
  return (
    <AuthCard
      title="Choose a new password"
      intro="If there's an account with this email, we sent it a 6-digit code."
      demoNote={
        sample && (
          <>
            No email was sent. Use the code <strong className="font-mono">{sample.code}</strong>. Passwords are never saved, so you still log
            in with <strong className="font-mono">{sample.password}</strong> afterwards.
          </>
        )
      }
      footer={footer}
    >
      <form key="reset" method="post" noValidate onSubmit={resetStep.onSubmit} className="flex flex-col gap-4">
        {resetStep.formError && <Alert tone="danger">{resetStep.formError}</Alert>}
        <OtpInput label="Code" value={resetStep.code} onChange={resetStep.onCodeChange} error={resetStep.errors.code} required />
        <PasswordField
          label="New password"
          field={resetStep.fields.password}
          error={resetStep.errors.password}
          hint="At least 8 characters, with a capital letter, a small letter and a number."
          autoComplete="new-password"
          isVisible={resetStep.isPasswordVisible}
          onToggle={resetStep.onTogglePassword}
        />
        <PasswordField
          label="Repeat new password"
          field={resetStep.fields.confirmPassword}
          error={resetStep.errors.confirmPassword}
          autoComplete="new-password"
          isVisible={resetStep.isPasswordVisible}
        />
        <Button type="submit" variant="highlight" fullWidth loading={resetStep.isBusy}>
          Change password
        </Button>
        <Button variant="ghost" fullWidth onClick={resetStep.onResend} loading={resetStep.isResending} disabled={resetStep.isBusy}>
          Send a new code
        </Button>
      </form>
    </AuthCard>
  );
}
