import { CabIcon, KeyIcon, MapPinIcon, ShieldCheckIcon } from "@car-rentals/ui";

const ROLES = [
  { Icon: MapPinIcon, tone: "tone-primary", title: "Customers", text: "Book a cab, a car with a driver or a self-drive car, and follow your trips." },
  { Icon: KeyIcon, tone: "tone-deep", title: "Partners", text: "Add cars and drivers, set prices for self-drive, and see what you earn." },
  { Icon: CabIcon, tone: "tone-accent", title: "Drivers", text: "Accept trips, start them with the customer's code, and see your pay." },
  { Icon: ShieldCheckIcon, tone: "tone-strong", title: "Our team", text: "Check new partners, cars and licences, and hand over self-drive cars." },
];

/** What each kind of account is for. Next to the login. */
export function LoginGuide() {
  return (
    <section aria-labelledby="login-guide" className="flex flex-col gap-6 text-foreground">
      <h2 id="login-guide">Where your login takes you</h2>
      <ul className="flex flex-col gap-5">
        {ROLES.map(({ Icon, tone, title, text }) => (
          <li key={title} className="flex gap-4">
            <span aria-hidden="true" className={`${tone} grid size-11 shrink-0 place-items-center rounded-card`}>
              <Icon className="size-5" />
            </span>
            <div>
              <h3 className="text-h4">{title}</h3>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
