import { Alert, Card, Switch } from "@car-rentals/ui";
import type { PreferencesState } from "../hooks/use-preferences";

const CHOICES = [
  { name: "email", label: "Email", description: "Messages about your bookings and payments." },
  { name: "sms", label: "SMS", description: "The same messages on your phone." },
  { name: "offers", label: "Offers", description: "News about offers, now and then." },
] as const;

export function PreferencesView({ preferences, isBusy, isDemo, onChange }: Omit<PreferencesState, "status"> & { isDemo: boolean }) {
  return (
    <Card as="section" aria-labelledby="preferences" className="max-w-3xl">
      <h2 id="preferences" className="text-h3">
        How we reach you
      </h2>
      <p>You always see messages on this page. Choose what else you want.</p>
      {isDemo && <Alert title="This is a demo">Your choices are saved, but we don&apos;t send any emails or SMS.</Alert>}
      <div className="flex flex-col items-start gap-4">
        {CHOICES.map(({ name, label, description }) => (
          <Switch
            key={name}
            label={label}
            description={description}
            checked={preferences[name]}
            onChange={(event) => onChange(name, event.target.checked)}
            disabled={isBusy}
          />
        ))}
      </div>
    </Card>
  );
}
