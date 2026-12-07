import Link from "next/link";
import { quizzes } from "@/lib/quizzes";

export function QuizHub() {
  return (
    <div className="quiz-shell">
      <header className="quiz-top">
        <div>
          <p className="eyebrow">Practice tests</p>
          <h1 className="quiz-title">Choose a quiz</h1>
          <p className="tagline">
            One question at a time. Each quiz tells you how many correct answers it takes to clear
            a question. Skip reveals the answer and puts that question back in the shuffle.
          </p>
        </div>
        <div className="quiz-top-actions">
          <Link className="ghost-btn" href="/">
            Rankings
          </Link>
        </div>
      </header>

      <div className="quiz-hub-grid">
        {quizzes.map((quiz) => (
          <Link key={quiz.id} href={quiz.href} className="quiz-hub-card">
            <p className="eyebrow">{quiz.title}</p>
            <h2>{quiz.subtitle}</h2>
            <p>{quiz.source}</p>
            <p className="quiz-hub-meta">{quiz.questions.length} questions</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
