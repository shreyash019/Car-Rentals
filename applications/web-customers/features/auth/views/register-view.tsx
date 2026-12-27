import Link from "next/link";
import { AuthCard, SignUpFormView } from "@car-rentals/web-kit/views";
import type { RegisterState } from "../hooks/use-register";

export function RegisterView({ isDemo, form, loginHref }: Pick<RegisterState, "form" | "loginHref"> & { isDemo: boolean }) {
  return (
    <AuthCard
      title="Sign up"
      demoNote={isDemo && "Use made-up details. They stay in this browser, and the password is never saved."}
      footer={
        <span>
          Already have an account?{" "}
          <Link href={loginHref} className="link">
            Log in
          </Link>
        </span>
      }
    >
      <SignUpFormView
        {...form}
        submitLabel="Sign up"
        terms={
          <>
            {/* New tabs, so nothing typed here gets lost. */}
            I accept the{" "}
            <Link href="/privacy" target="_blank" className="link">
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link href="/terms" target="_blank" className="link">
              Terms &amp; Conditions
            </Link>
          </>
        }
      />
    </AuthCard>
  );
}
