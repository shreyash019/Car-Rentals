import { CalendarIcon, KeyIcon, ShieldCheckIcon, TagIcon } from "@car-rentals/ui";

const PROMISES = [
  { Icon: TagIcon, tone: "tone-primary-subtle", title: "The price comes first", body: "See every part of it, with tax on its own line, before you book." },
  { Icon: ShieldCheckIcon, tone: "tone-deep-subtle", title: "Everyone is checked", body: "Our team checks every partner, driver and car before they start." },
  { Icon: KeyIcon, tone: "tone-warning-subtle", title: "Your own start code", body: "A trip with a driver starts only with the code on your trip page." },
  { Icon: CalendarIcon, tone: "tone-success-subtle", title: "Plans can change", body: "Cancel for free until the trip starts, or until you collect the car." },
];

export function Promises() {
  return (
    <section aria-label="What you can count on" className="page-container pt-section">
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-gutter">
        {PROMISES.map(({ Icon, tone, title, body }) => (
          <li key={title} className="flex gap-4 lg:flex-col lg:gap-3">
            <span aria-hidden="true" className={`${tone} grid size-12 shrink-0 place-items-center rounded-card`}>
              <Icon className="size-6" />
            </span>
            <div>
              <h2 className="text-h4">{title}</h2>
              <p className="mt-1 text-muted-foreground">{body}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
