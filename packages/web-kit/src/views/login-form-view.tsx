import { Alert, Button, Input } from "@car-rentals/ui";
import type { LoginFormState } from "../hooks/use-login-form";
import { PasswordField } from "./password-field";

export function LoginFormView({ fields, errors, formError, isBusy, isPasswordVisible, onTogglePassword, onSubmit }: LoginFormState) {
  return (
    // method="post" keeps the password out of the URL if JavaScript hasn't loaded.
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
  );
}

/** Help for people who try the demo. */
export function SampleLoginNote({ password, onUseSample }: { password: string; onUseSample?: () => void }) {
  return (
    <>
      <p>
        Every sample account uses the password <strong className="font-mono">{password}</strong>. Please don&apos;t type a real one.
      </p>
      <Button size="sm" variant="outline" className="mt-2" onClick={onUseSample}>
        Fill in a sample login
      </Button>
    </>
  );
}
