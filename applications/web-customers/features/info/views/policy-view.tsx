import { Alert } from "@car-rentals/ui";
import type { Policy } from "../content/types";

export function PolicyView({ title, intro, sections }: Policy) {
  return (
    <article className="flex max-w-3xl flex-col gap-gutter">
      <h1>{title}</h1>
      <p className="text-body-lg text-muted-foreground">{intro}</p>
      <Alert title="This is a sample">It describes how the demo works. It isn&apos;t a legal text.</Alert>
      {sections.map((section) => (
        <section key={section.title} aria-label={section.title} className="flex flex-col gap-3">
          <h2 className="text-h3">{section.title}</h2>
          {section.paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </section>
      ))}
    </article>
  );
}
