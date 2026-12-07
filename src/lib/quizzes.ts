import accy from "@/data/accy-6100-questions.json";
import accy6100m59 from "@/data/accy-6100-m5-9-questions.json";
import accy6100guide from "@/data/accy-6100-practice-guide-questions.json";
import accy6100test3 from "@/data/accy-6100-audit-test-3-questions.json";
import accy6900 from "@/data/accy-6900-h1-h3-questions.json";
import accy6900Timeline from "@/data/accy-6900-h2-timeline-questions.json";
import itAudit from "@/data/it-audit-1-questions.json";
import itAuditFinal from "@/data/it-audit-final-questions.json";
import { MASTERY_STREAK, type QuizQuestion } from "@/lib/quiz";

export type StudySection = {
  title: string;
  body: string;
};

export type QuizDefinition = {
  id: string;
  href: string;
  title: string;
  subtitle: string;
  source: string;
  storageKey: string;
  questions: QuizQuestion[];
  studySections?: Record<string, StudySection>;
  /** Consecutive correct answers required to complete a question. Defaults to two. */
  masteryStreak?: number;
};

export const quizzes: QuizDefinition[] = [
  {
    id: "it-audit-final",
    href: "/quiz/it-audit-final",
    title: itAuditFinal.title,
    subtitle: itAuditFinal.subtitle,
    source: itAuditFinal.source,
    storageKey: "it-audit-final-quiz-v2",
    questions: itAuditFinal.questions,
    studySections: itAuditFinal.studySections,
    masteryStreak: 1,
  },
  {
    id: "accy-6100-audit-test-3",
    href: "/quiz/accy-6100-audit-test-3",
    title: accy6100test3.title,
    subtitle: accy6100test3.subtitle,
    source: accy6100test3.source,
    storageKey: "accy-6100-audit-test-3-quiz-v1",
    questions: accy6100test3.questions,
  },
  {
    id: "accy-6100",
    href: "/quiz/accy-6100",
    title: accy.title,
    subtitle: accy.subtitle,
    source: accy.source,
    storageKey: "accy6100-exam1-quiz-v1",
    questions: accy.questions,
  },
  {
    id: "accy-6100-m5-9",
    href: "/quiz/accy-6100-m5-9",
    title: accy6100m59.title,
    subtitle: accy6100m59.subtitle,
    source: accy6100m59.source,
    storageKey: "accy-6100-m5-9-quiz-v1",
    questions: accy6100m59.questions,
  },
  {
    id: "accy-6100-practice-guide",
    href: "/quiz/accy-6100-practice-guide",
    title: accy6100guide.title,
    subtitle: accy6100guide.subtitle,
    source: accy6100guide.source,
    storageKey: "accy-6100-practice-guide-quiz-v1",
    questions: accy6100guide.questions,
  },
  {
    id: "it-audit-1",
    href: "/quiz/it-audit-1",
    title: itAudit.title,
    subtitle: itAudit.subtitle,
    source: itAudit.source,
    storageKey: "it-audit-1-quiz-v1",
    questions: itAudit.questions,
  },
  {
    id: "accy-6900-h1-h3",
    href: "/quiz/accy-6900-h1-h3",
    title: accy6900.title,
    subtitle: accy6900.subtitle,
    source: accy6900.source,
    storageKey: "accy-6900-h1-h3-quiz-v1",
    questions: accy6900.questions,
  },
  {
    id: "accy-6900-h2-timeline",
    href: "/quiz/accy-6900-h2-timeline",
    title: accy6900Timeline.title,
    subtitle: accy6900Timeline.subtitle,
    source: accy6900Timeline.source,
    storageKey: "accy-6900-h2-timeline-quiz-v1",
    questions: accy6900Timeline.questions,
  },
];

export function getQuiz(id: string): QuizDefinition | undefined {
  return quizzes.find((quiz) => quiz.id === id);
}

export function quizQuestionIds(quiz: QuizDefinition): number[] {
  return quiz.questions.map((question) => question.id);
}

export function quizQuestionMap(quiz: QuizDefinition): Map<number, QuizQuestion> {
  return new Map(quiz.questions.map((question) => [question.id, question]));
}

export function quizMasteryStreak(quiz: QuizDefinition): number {
  return Math.max(1, quiz.masteryStreak ?? MASTERY_STREAK);
}
