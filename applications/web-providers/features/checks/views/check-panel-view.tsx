import type { ReactNode } from "react";
import type { CheckView } from "@car-rentals/core";
import { Alert, Badge, Button, Card, FileUpload } from "@car-rentals/ui";
import { CheckStepsView } from "@car-rentals/web-kit/views";
import type { CheckPanelState } from "../hooks/use-check-panel";

export function CheckStatusView({ check, children }: { check: CheckView; children?: ReactNode }) {
  const { state, title, message, progress, papers, canEdit } = check;
  return (
    <Card as="section" aria-labelledby="papers">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="papers">
          Papers and check
        </h2>
        <Badge tone={state.tone}>{state.label}</Badge>
      </div>
      <CheckStepsView progress={progress} />
      <div role="status" className="flex flex-col gap-2">
        <h3>{title}</h3>
        <p>{message}</p>
      </div>
      {!canEdit && (
        <ul className="flex flex-col gap-2">
          {papers.map(({ kind, label, file }) => (
            <li key={kind} className="flex flex-col">
              <span className="font-medium">{label}</span>
              {file && (
                <span className="text-small break-words text-muted-foreground">
                  {file.name} · {file.time}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {children}
    </Card>
  );
}

export function PaperFormView({ formRef, maxSize, papers, formError, isSaving, isSending, isDemo, onSend }: CheckPanelState & { isDemo: boolean }) {
  return (
    <form ref={formRef} aria-label="Papers" noValidate onSubmit={onSend} className="flex flex-col gap-4">
      {isDemo && (
        <Alert tone="warning" title="This is a demo">
          Please don&apos;t use real papers. Any picture works, and we keep only its file name.
        </Alert>
      )}
      {papers.map(({ kind, label, savedNote, error, onFiles }) => (
        <FileUpload
          key={kind}
          label={label}
          hint={savedNote ?? "An image or a PDF of up to 5 MB."}
          accept="image/*,.pdf"
          maxSize={maxSize}
          error={error}
          onFilesChange={onFiles}
          disabled={isSending}
          required
          // The hint already names the saved file, also after a reload.
          classNames={{ list: "hidden", dropzone: "py-4" }}
        />
      ))}
      {formError && <Alert tone="danger">{formError}</Alert>}
      <Button type="submit" size="lg" loading={isSending} disabled={isSaving} className="w-full sm:w-auto sm:self-start">
        Send for a check
      </Button>
    </form>
  );
}
