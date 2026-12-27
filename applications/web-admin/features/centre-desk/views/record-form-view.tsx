import { Alert, Button, Checkbox, FileUpload, Input, Select, Textarea } from "@car-rentals/ui";
import type { RecordFormState } from "../hooks/use-record-form";

type RecordFormViewProps = RecordFormState & {
  label: string;
  submitLabel: string;
  isDemo: boolean;
  /** Name of the approved file. Only at the handover. */
  licenceFile?: string;
};

export function RecordFormView({ label, submitLabel, isDemo, licenceFile, formRef, fields, fuelOptions, photos, errors, formError, isBusy, onSubmit }: RecordFormViewProps) {
  return (
    <form ref={formRef} aria-label={label} noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      {licenceFile && (
        <Checkbox
          {...fields.licenceSeen}
          variant="card"
          label="I checked the original driving licence"
          description={`It is valid, and it belongs to this customer. An admin approved the file ${licenceFile}.`}
          error={errors.licenceSeen}
        />
      )}
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Input {...fields.km} label="Km on the car" inputMode="numeric" autoComplete="off" endIcon="km" error={errors.km} required />
        <Select {...fields.fuel} label="Fuel or battery" options={fuelOptions} placeholder="Choose" error={errors.fuel} required />
      </div>
      {isDemo && (
        <Alert tone="warning" title="This is a demo">
          Please don&apos;t use real photos of people, papers or plates. Any picture works, and we keep only its file name.
        </Alert>
      )}
      <FileUpload
        key={photos.uploadKey}
        label="Photos of the car"
        hint="Every side of the car and every scratch. 1 to 10 images of up to 5 MB each. Choose them all at once."
        accept="image/*"
        multiple
        maxSize={photos.maxSize}
        onFilesChange={photos.onFiles}
        error={errors.photos}
        required
        classNames={{ dropzone: "py-4" }}
      />
      <Textarea {...fields.note} label="Note (optional)" hint="The customer can read this." rows={3} error={errors.note} />
      {formError && <Alert tone="danger">{formError}</Alert>}
      <Button type="submit" size="lg" loading={isBusy} className="w-full sm:w-auto sm:self-start">
        {submitLabel}
      </Button>
    </form>
  );
}
