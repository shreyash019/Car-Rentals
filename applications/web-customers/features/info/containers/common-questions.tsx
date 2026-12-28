import { COMMON_QUESTION_IDS, HELP_TOPICS } from "../content/help";
import { CommonQuestionsView } from "../views/common-questions-view";

const ALL = HELP_TOPICS.flatMap(({ title, questions }) => questions.map((question) => ({ ...question, topic: title })));
const COMMON = COMMON_QUESTION_IDS.flatMap((id) => ALL.filter((question) => question.id === id));

/** A few answers from the Help page. */
export const CommonQuestions = () => <CommonQuestionsView questions={COMMON} />;
