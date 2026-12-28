import { Accordion, Badge } from "@car-rentals/ui";
import type { HelpTopic } from "../content/types";

type CommonQuestionsViewProps = { questions: (HelpTopic["questions"][number] & { topic: string })[] };

/** Each question names its topic, because here it stands without the heading of the Help page. */
export function CommonQuestionsView({ questions }: CommonQuestionsViewProps) {
  return (
    <Accordion
      className="max-w-3xl"
      items={questions.map(({ id, topic, title, content }) => ({
        id,
        content,
        title: (
          <span className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-3">
            <Badge tone="primary">{topic}</Badge>
            {title}
          </span>
        ),
      }))}
    />
  );
}
