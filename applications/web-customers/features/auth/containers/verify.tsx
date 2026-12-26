"use client";

import { DEMO_LOGIN } from "@car-rentals/demo-panel";
import { useVerify } from "../hooks/use-verify";
import { VerifyView } from "../views/verify-view";

export function Verify() {
  return <VerifyView {...useVerify()} sampleCode={DEMO_LOGIN?.code} />;
}
