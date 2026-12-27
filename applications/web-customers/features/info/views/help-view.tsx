import Link from "next/link";
import { Accordion } from "@car-rentals/ui";
import type { HelpTopic } from "../content/types";

const MORE = [
  { href: "/account/problems/new", label: "Report a problem" },
  { href: "/pricing", label: "Prices" },
  { href: "/cancellation-policy", label: "Cancellation policy" },
  { href: "/centres", label: "Our centres and their phone numbers" },
];

export function HelpView({ topics }: { topics: HelpTopic[] }) {
  return (
    <div className="flex max-w-3xl flex-col gap-10">
      {topics.map(({ title, questions }) => (
        <section key={title} aria-label={title} className="flex flex-col gap-4">
          <h2 className="text-h3">{title}</h2>
          <Accordion items={questions} />
        </section>
      ))}
      <section aria-labelledby="more" className="flex flex-col gap-4">
        <h2 id="more" className="text-h3">
          Read more
        </h2>
        <ul className="flex flex-col items-start gap-3">
          {MORE.map(({ href, label }) => (
            <li key={href}>
              <Link href={href} className="link">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
