import type { ReactNode } from "react";
import Link from "next/link";
import type { LicenceView } from "@car-rentals/core";
import { Alert, Badge, Button, FileUpload, buttonVariants } from "@car-rentals/ui";
import { CheckStepsView } from "@car-rentals/web-kit/views";
import type { LicenceFormState } from "../hooks/use-licence-form";

type LicenceStatusViewProps = { licence: LicenceView; nextHref?: string; children?: ReactNode };

export function LicenceStatusView({ licence, nextHref, children }: LicenceStatusViewProps) {
  const { state, title, message, progress, file, isApproved } = licence;
  return (
    <section aria-labelledby="licence" className="flex max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="licence">
          Driving licence
        </h2>
        <Badge tone={state.tone}>{state.label}</Badge>
      </div>
      <CheckStepsView progress={progress} />
      <div role="status" className="flex flex-col gap-2">
        <h3>{title}</h3>
        <p>{message}</p>
        {file && (
          <p className="text-small break-words text-muted-foreground">
            {file.name} · {file.time}
          </p>
        )}
      </div>
      {children}
      {nextHref ? (
        <Link href={nextHref} className={buttonVariants({ variant: isApproved ? "primary" : "outline", className: "self-start" })}>
          Back to your car
        </Link>
      ) : (
        isApproved && (
          <Link href="/self-drive" className={buttonVariants({ className: "self-start" })}>
            Find a car
          </Link>
        )
      )}
    </section>
  );
}

export function LicenceFormView({ formRef, maxSize, fileError, error, isBusy, isDemo, onFiles, onSubmit }: LicenceFormState & { isDemo: boolean }) {
  return (
    <form ref={formRef} aria-label="Send your driving licence" noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      {isDemo && (
        <Alert tone="warning" title="This is a demo">
          Please don&apos;t use a real licence. Any picture works, and we keep only its file name.
        </Alert>
      )}
      <FileUpload
        label="Photo or scan of your licence"
        hint="An image or a PDF of up to 5 MB. Your name and the dates must be easy to read."
        accept="image/*,.pdf"
        maxSize={maxSize}
        error={fileError}
        onFilesChange={onFiles}
        disabled={isBusy}
        required
      />
      {error && <Alert tone="danger">{error}</Alert>}
      <Button type="submit" size="lg" loading={isBusy} className="w-full sm:w-auto sm:self-start">
        Send licence
      </Button>
    </form>
  );
}
