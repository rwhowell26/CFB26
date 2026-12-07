import type { Metadata } from "next";
import { QuizHub } from "@/components/QuizHub";

export const metadata: Metadata = {
  title: "Practice quizzes",
  description: "Choose a practice quiz. Each quiz lists how many times you need to get a question right before it leaves the deck.",
};

export default function QuizIndexPage() {
  return (
    <main>
      <QuizHub />
    </main>
  );
}
