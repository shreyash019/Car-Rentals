"use client";

import { IS_DEMO } from "@car-rentals/demo-panel";
import { LoadError } from "@car-rentals/web-kit/views";
import { SectionSkeleton } from "@/components/section-skeleton";
import { useLicenceForm } from "../hooks/use-licence-form";
import { LicenceFormView, LicenceStatusView } from "../views/licence-view";

export function DrivingLicence() {
  const { licence, nextHref, form } = useLicenceForm();
  if (licence.status === "LOADING") return <SectionSkeleton />;
  if (licence.status === "ERROR") return <LoadError title="We couldn't load your licence" {...licence} />;
  return (
    <LicenceStatusView licence={licence.data} nextHref={nextHref}>
      {licence.data.canUpload && <LicenceFormView {...form} isDemo={IS_DEMO} />}
    </LicenceStatusView>
  );
}
