import Link from "next/link";
import { Alert, Button, Input, ZoneLink } from "@car-rentals/ui";
import { AuthCard, PasswordField } from "@car-rentals/web-kit/views";
import type { LoginState } from "../hooks/use-login";

/** Everyone uses the same form. Only the words depend on the page people asked for. */
const DOORS: Record<LoginState["pageRole"], { title: string; intro: string }> = {
  CUSTOMER: { title: "Log in", intro: "Book cars and follow your trips." },
  PARTNER: { title: "Partner log in", intro: "Use your partner account to manage your cars, drivers and bookings." },
  DRIVER: { title: "Driver log in", intro: "Use your driver account. Your partner creates it with your email." },
  ADMIN: { title: "Staff log in", intro: "Use your admin account to open these pages." },
  CENTRE_STAFF: { title: "Staff log in", intro: "Use the account of your centre to open these pages." },
};

type LoginViewProps = Omit<LoginState, "isLoading" | "loggedIn"> & { isDemo: boolean };

export function LoginView({ pageRole, doors, registerHref, forgotPasswordHref, form, isDemo }: LoginViewProps) {
  const isForCustomers = pageRole === "CUSTOMER";
  return (
    <AuthCard
      {...DOORS[pageRole]}
      footer={
        <>
          <Link href={forgotPasswordHref} className="link">
            Forgot your password?
          </Link>
          {isForCustomers && (
            <Link href={registerHref} className="link">
              Create an account
            </Link>
          )}
          {pageRole === "PARTNER" && (
            <ZoneLink zone="providers" href="/onboarding" className="link">
              Become a partner
            </ZoneLink>
          )}
          {(pageRole === "PARTNER" || pageRole === "DRIVER") && (
            <Link href={doors.customer} className="link">
              Customer log in
            </Link>
          )}
          {isForCustomers && (
            <div className="mt-3 flex basis-full flex-wrap gap-x-4 gap-y-1 border-t border-border pt-4 *:py-1">
              <p className="basis-full">Drive or rent out cars with us?</p>
              <Link href={doors.partner} className="link">
                Partner log in
              </Link>
              <Link href={doors.driver} className="link">
                Driver log in
              </Link>
            </div>
          )}
          {isDemo && <p className="basis-full text-muted-foreground">Demo: to try a sample person, open &ldquo;Demo controls&rdquo; at the end of the page. Never type a real password.</p>}
        </>
      }
    >
      <LoginFormView {...form} />
    </AuthCard>
  );
}

function LoginFormView({ fields, errors, formError, isBusy, isPasswordVisible, onTogglePassword, onSubmit }: LoginState["form"]) {
  return (
    // method="post" keeps the password out of the URL if JavaScript hasn't loaded.
    <form method="post" noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      {formError && <Alert tone="danger" className="fx-shake">{formError}</Alert>}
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
