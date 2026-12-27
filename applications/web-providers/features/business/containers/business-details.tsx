"use client";

import type { ReactNode } from "react";
import type { PartnerAccountView } from "@car-rentals/core";
import { useBusiness } from "../hooks/use-business";
import { BusinessFactsView, BusinessFormView } from "../views/business-view";

/** `children` hide while the details change, so nothing gets sent without them. */
export function BusinessDetails({ account, children }: { account: PartnerAccountView; children?: ReactNode }) {
  const { isEditing, form, ...view } = useBusiness(account);
  if (isEditing) return <BusinessFormView {...form} />;
  return (
    <>
      <BusinessFactsView {...view} />
      {children}
    </>
  );
}
