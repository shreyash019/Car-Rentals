"use client";

import { DEMO_LOGIN } from "@car-rentals/demo-panel";
import { AuthCardSkeleton, LoadError } from "@car-rentals/web-kit/views";
import { WrongAccount } from "@/features/auth";
import { BusinessDetails } from "@/features/business";
import { CheckPanel } from "@/features/checks";
import { useAccountStep, useCodeStep, useOnboarding } from "../hooks/use-onboarding";
import { AccountStepView, CodeStepView, DoneView, OnboardingView } from "../views/onboarding-view";

function AccountStep() {
  return <AccountStepView form={useAccountStep()} isDemo={DEMO_LOGIN !== undefined} />;
}

function CodeStep() {
  return <CodeStepView form={useCodeStep()} sampleCode={DEMO_LOGIN?.code} />;
}

export function Onboarding() {
  const state = useOnboarding();
  switch (state.status) {
    case "LOADING":
      return <AuthCardSkeleton fields={5} />;
    case "ERROR":
      return <LoadError title="We couldn't load your sign-up" {...state} />;
    case "WRONG_ACCOUNT":
      return <WrongAccount pagesFor="partners" />;
    case "SIGN_UP":
      return (
        <OnboardingView {...state}>
          <AccountStep />
        </OnboardingView>
      );
    case "CODE":
      return (
        <OnboardingView {...state}>
          <CodeStep />
        </OnboardingView>
      );
    case "BUSINESS":
      return (
        <OnboardingView {...state}>
          <BusinessDetails account={state.account}>
            <CheckPanel check={state.account.check} />
          </BusinessDetails>
        </OnboardingView>
      );
    case "DONE":
      return (
        <OnboardingView {...state}>
          <DoneView check={state.account.check} />
        </OnboardingView>
      );
  }
}
