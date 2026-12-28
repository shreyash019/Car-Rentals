import type { ReactNode } from "react";
import Link from "next/link";
import type { CheckView } from "@car-rentals/core";
import { Badge, Card, Stepper, ZoneLink, buttonVariants, type Step } from "@car-rentals/ui";
import { AuthCard, CheckStepsView, CodeFormView, SignUpFormView } from "@car-rentals/web-kit/views";
import type { useAccountStep, useCodeStep } from "../hooks/use-onboarding";

export function OnboardingView({ steps, current, children }: { steps: Step[]; current: number; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-gutter">
      <h1 className="text-center">Become a partner</h1>
      <Stepper steps={steps} current={current} />
      {children}
    </div>
  );
}

export function AccountStepView({ form, isDemo }: { form: ReturnType<typeof useAccountStep>; isDemo: boolean }) {
  return (
    <AuthCard
      titleAs="h2"
      title="Create your account"
      intro="You log in with it later."
      demoNote={isDemo && "Use made-up details. They stay in this browser, and the password is never saved."}
      footer={
        <span>
          Already a partner?{" "}
          <ZoneLink zone="customers" href="/login?next=%2Fproviders%2Fdashboard" className="link">
            Log in
          </ZoneLink>
        </span>
      }
    >
      <SignUpFormView
        {...form}
        submitLabel="Continue"
        terms={
          <>
            {/* New tabs, so nothing typed here gets lost. */}
            I accept the{" "}
            <ZoneLink zone="customers" href="/privacy" target="_blank" className="link">
              Privacy Policy
            </ZoneLink>{" "}
            and{" "}
            <ZoneLink zone="customers" href="/terms" target="_blank" className="link">
              Terms &amp; Conditions
            </ZoneLink>
          </>
        }
      />
    </AuthCard>
  );
}

export function CodeStepView({ form, sampleCode }: { form: ReturnType<typeof useCodeStep>; sampleCode?: string }) {
  return (
    <AuthCard
      titleAs="h2"
      title="Check your email"
      intro="We sent you a 6-digit code. It works for 10 minutes."
      demoNote={
        sampleCode && (
          <>
            No email was sent. Use the code <strong className="font-mono">{sampleCode}</strong>.
          </>
        )
      }
      footer={
        <Link href="/onboarding" className="link">
          Use another email
        </Link>
      }
    >
      <CodeFormView {...form} submitLabel="Continue" />
    </AuthCard>
  );
}

export function DoneView({ check: { state, title, message, progress } }: { check: CheckView }) {
  return (
    <Card as="section" aria-labelledby="done" className="items-center text-center">
      <Badge tone={state.tone}>{state.label}</Badge>
      <h2 id="done">
        {title}
      </h2>
      <p>{message}</p>
      <CheckStepsView progress={progress} />
      <Link href="/dashboard" className={buttonVariants()}>
        Go to your dashboard
      </Link>
    </Card>
  );
}
