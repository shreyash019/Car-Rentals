import Link from "next/link";
import { Alert, Button, Input, ZoneLink } from "@car-rentals/ui";
import { AuthCard, PasswordField } from "@car-rentals/web-kit/views";
import type { LoginState } from "../hooks/use-login";

/** Why people are here, when they asked for a page of one role. */
const INTRO: Record<LoginState["pageRole"], string> = {
  CUSTOMER: "One login for everyone. Your account opens the right pages.",
  PARTNER: "To open the partner pages, use a partner account.",
  DRIVER: "To open the driver pages, use a driver account. Your partner creates it with your email.",
  ADMIN: "To open the admin pages, use an admin account.",
  CENTRE_STAFF: "To open the centre desk, use the account of a centre.",
};

type Sample = { label: string; email: string; password: string };

type LoginViewProps = Omit<LoginState, "isLoading" | "loggedIn"> & {
  /** People to try the demo with. */
  samples: Sample[];
};

export function LoginView({ pageRole, samples, onUseSample, registerHref, forgotPasswordHref, form }: LoginViewProps) {
  return (
    <AuthCard
      title="Log in"
      intro={INTRO[pageRole]}
      demoNote={samples.length > 0 && <SampleLogins samples={samples} isBusy={form.isBusy} onUseSample={onUseSample} />}
      footer={
        <>
          <Link href={forgotPasswordHref} className="link">
            Forgot your password?
          </Link>
          <Link href={registerHref} className="link">
            Create a customer account
          </Link>
          <ZoneLink zone="providers" href="/onboarding" className="link">
            Become a partner
          </ZoneLink>
        </>
      }
    >
      <LoginFormView {...form} />
    </AuthCard>
  );
}

function SampleLogins({ samples, isBusy, onUseSample }: Pick<LoginViewProps, "samples" | "onUseSample"> & { isBusy: boolean }) {
  return (
    <>
      <p>Log in with one click. Every role sees different pages.</p>
      <ul className="my-3 flex flex-wrap gap-2">
        {samples.map(({ label, ...login }) => (
          <li key={login.email}>
            <Button size="sm" variant="outline" disabled={isBusy} onClick={() => onUseSample(login)}>
              {label}
            </Button>
          </li>
        ))}
      </ul>
      <p>
        They all use the password <strong className="font-mono">{samples[0]?.password}</strong>. Please don&apos;t type a real one.
      </p>
    </>
  );
}

function LoginFormView({ fields, errors, formError, isBusy, isPasswordVisible, onTogglePassword, onSubmit }: LoginState["form"]) {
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
      <Button type="submit" fullWidth loading={isBusy}>
        Log in
      </Button>
    </form>
  );
}
