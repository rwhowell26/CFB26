"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  answerLetters,
  applyAnswer,
  createInitialState,
  displayChoices,
  isComplete,
  isSelectAll,
  pendingStreakCount,
  skipQuestion,
  type DisplayChoice,
} from "@/lib/quiz";
import {
  quizMasteryStreak,
  quizQuestionIds,
  quizQuestionMap,
  type QuizDefinition,
} from "@/lib/quizzes";
import { saveQuizState, useIsClient, useQuizStore } from "@/lib/quiz-store";

type Feedback = {
  correct: boolean;
  masteredNow: boolean;
  streak: number;
  skipped?: boolean;
};

export function QuizApp({ quiz }: { quiz: QuizDefinition }) {
  const isClient = useIsClient();
  const [state, setState] = useQuizStore(quiz);
  const [reviewId, setReviewId] = useState<number | null>(null);
  const [deal, setDeal] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const ids = useMemo(() => quizQuestionIds(quiz), [quiz]);
  const questions = useMemo(() => quizQuestionMap(quiz), [quiz]);
  const activeId = reviewId ?? state.queue[0] ?? null;
  const question = activeId != null ? questions.get(activeId) ?? null : null;
  const choices = useMemo((): DisplayChoice[] => {
    if (activeId == null) {
      return [];
    }
    const nextQuestion = questions.get(activeId);
    if (!nextQuestion) {
      return [];
    }
    void deal;
    return displayChoices(nextQuestion.choices, Math.random, {
      remapLetters: !isSelectAll(nextQuestion) && !nextQuestion.studyRef,
    });
  }, [activeId, deal, questions]);

  const completed = state.mastered.length;
  const total = quiz.questions.length;
  const mastery = quizMasteryStreak(quiz);
  const oneAway = pendingStreakCount(state, ids, mastery);
  const complete = isComplete(state, total);
  const currentStreak = activeId != null ? (state.streaks[String(activeId)] ?? 0) : 0;
  const progressLabel = `${completed} of ${total} questions completed`;
  const studySection =
    question?.studyRef && quiz.studySections ? quiz.studySections[question.studyRef] : undefined;
  const showStudy = Boolean(feedback && !feedback.correct && !feedback.skipped && studySection);

  useEffect(() => {
    if (!showStudy) {
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.getElementById("quiz-study-dialog")?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [showStudy]);

  const onSubmit = () => {
    if (selected.length === 0 || !question || feedback) {
      return;
    }
    const result = applyAnswer(state, selected.join(","), questions, Math.random, mastery);
    setReviewId(result.questionId);
    setState(result.state);
    setFeedback({
      correct: result.correct,
      masteredNow: result.masteredNow,
      streak: result.streak,
    });
  };

  const onSkip = () => {
    if (!question || feedback) {
      return;
    }
    const result = skipQuestion(state);
    setReviewId(result.questionId);
    setState(result.state);
    setFeedback({
      correct: false,
      masteredNow: false,
      streak: 0,
      skipped: true,
    });
  };

  const onNext = () => {
    setFeedback(null);
    setSelected([]);
    setReviewId(null);
    setDeal((value) => value + 1);
  };

  const toggleChoice = (letter: string, selectAll: boolean) => {
    if (feedback) {
      return;
    }
    if (!selectAll) {
      setSelected([letter]);
      return;
    }
    setSelected((current) =>
      current.includes(letter) ? current.filter((item) => item !== letter) : [...current, letter],
    );
  };

  const onReset = () => {
    if (!window.confirm("Reset all quiz progress? Completed questions will return to the deck.")) {
      return;
    }
    setFeedback(null);
    setSelected([]);
    setReviewId(null);
    setDeal((value) => value + 1);
    saveQuizState(quiz, createInitialState(ids));
  };

  if (!isClient) {
    return (
      <div className="quiz-shell">
        <p className="boot">Loading quiz…</p>
      </div>
    );
  }

  return (
    <div className="quiz-shell">
      <header className="quiz-top">
        <div>
          <p className="eyebrow">{quiz.title}</p>
          <h1 className="quiz-title">{quiz.subtitle}</h1>
          <p className="tagline">{quiz.source}</p>
        </div>
        <div className="quiz-top-actions">
          <Link className="ghost-btn" href="/quiz">
            All quizzes
          </Link>
          <Link className="ghost-btn" href="/">
            Rankings
          </Link>
          <button type="button" className="ghost-btn" onClick={onReset}>
            Reset quiz
          </button>
        </div>
      </header>

      <section className="quiz-progress" aria-label="Quiz progress">
        <div className="quiz-progress-copy">
          <p className="section-label">Questions completed</p>
          <p className="quiz-progress-count">{progressLabel}</p>
          <p className="quiz-progress-hint">
            {mastery === 1
              ? "A question leaves the deck after one correct answer. Skip reveals the answer and puts it back in the shuffle."
              : `A question stays in the shuffle until you get it right ${mastery} times in a row. Miss it and the streak resets.`}
            {oneAway ? ` ${oneAway} question${oneAway === 1 ? "" : "s"} one correct away.` : ""}
          </p>
        </div>
        <div
          className="quiz-progress-bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={completed}
          aria-label={progressLabel}
        >
          <span style={{ width: `${total ? (completed / total) * 100 : 0}%` }} />
        </div>
      </section>

      {(complete || !question) && !feedback ? (
        <section className="quiz-card quiz-complete">
          <p className="eyebrow">Deck cleared</p>
          <h2>
            {mastery === 1
              ? "You completed every question."
              : "You completed every question twice in a row."}
          </h2>
          <p>All {total} questions are done. Reset the quiz whenever you want another pass.</p>
          <button type="button" className="primary-btn" onClick={onReset}>
            Start over
          </button>
        </section>
      ) : question ? (
        <section className="quiz-card">
          <p className="eyebrow">{question.module}</p>
          <p className="quiz-item-meta">
            Question {question.id} of {total}
            {feedback || mastery === 1
              ? null
              : ` · ${Math.min(currentStreak, mastery)}/${mastery} in a row`}
          </p>
          {question.lesson ? (
            <aside className="quiz-lesson" aria-label="Background for this question">
              <p className="section-label">Read this first</p>
              <p className="quiz-lesson-body">{question.lesson}</p>
            </aside>
          ) : null}
          <h2 id="quiz-prompt" className="quiz-prompt">
            {question.prompt}
          </h2>
          {isSelectAll(question) ? (
            <p className="quiz-select-hint">Select every correct option. Partial credit is not given.</p>
          ) : null}

          <div
            className="quiz-choices"
            role={isSelectAll(question) ? "group" : "radiogroup"}
            aria-labelledby="quiz-prompt"
            aria-disabled={Boolean(feedback)}
            onKeyDown={(event) => {
              if (feedback) {
                if (showStudy) {
                  return;
                }
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onNext();
                }
                return;
              }
              const keyIndex = ["1", "2", "3", "4", "5", "6", "a", "b", "c", "d", "e", "f", "A", "B", "C", "D", "E", "F"].indexOf(
                event.key,
              );
              if (keyIndex >= 0) {
                const choice = choices[keyIndex % 6];
                if (choice && keyIndex % 6 < choices.length) {
                  toggleChoice(choice.originalLetter, isSelectAll(question));
                }
              }
              if (event.key === "Enter" && selected.length > 0) {
                event.preventDefault();
                onSubmit();
              }
            }}
          >
            {choices.map((choice) => {
              const isSelected = selected.includes(choice.originalLetter);
              const correctLetters = answerLetters(question.answer);
              const showCorrect = Boolean(feedback && correctLetters.includes(choice.originalLetter));
              const showWrong = Boolean(feedback && isSelected && !correctLetters.includes(choice.originalLetter));
              return (
                <button
                  key={choice.originalLetter}
                  type="button"
                  role={isSelectAll(question) ? "checkbox" : "radio"}
                  aria-checked={isSelected}
                  className={[
                    "quiz-choice",
                    isSelected ? "selected" : "",
                    showCorrect ? "correct" : "",
                    showWrong ? "wrong" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  disabled={Boolean(feedback)}
                  onClick={() => toggleChoice(choice.originalLetter, isSelectAll(question))}
                >
                  <span className="quiz-choice-letter">{choice.letter}</span>
                  <span>{choice.text}</span>
                </button>
              );
            })}
          </div>

          {feedback ? (
            <div
              className={`quiz-feedback ${
                feedback.correct ? "ok" : feedback.skipped ? "skip" : "bad"
              }`}
            >
              <p className="quiz-feedback-title">
                {feedback.skipped
                  ? "Skipped"
                  : feedback.correct
                    ? feedback.masteredNow
                      ? "Correct — completed"
                      : "Correct"
                    : "Incorrect"}
              </p>
              <p>
                {feedback.skipped
                  ? "The answer is below. This question goes back into the shuffle."
                  : feedback.correct
                    ? feedback.masteredNow
                      ? mastery === 1
                        ? "This question is removed from the deck."
                        : "Two in a row. This question is removed from the deck."
                      : `Nice. Get it right one more time in a row to complete it (${feedback.streak}/${mastery}).`
                    : mastery === 1
                      ? "This question goes back into the shuffle."
                      : "Streak reset. This question goes back into the shuffle."}
              </p>
              <p className="quiz-explanation">{question.explanation}</p>
              {showStudy ? null : (
                <button type="button" className="primary-btn" onClick={onNext}>
                  {state.queue.length ? "Next question" : "See results"}
                </button>
              )}
            </div>
          ) : (
            <div className="quiz-actions">
              <button
                type="button"
                className="primary-btn"
                onClick={onSubmit}
                disabled={selected.length === 0}
              >
                Check answer
              </button>
              <button type="button" className="ghost-btn" onClick={onSkip}>
                Skip question
              </button>
            </div>
          )}
        </section>
      ) : null}

      {showStudy && question && studySection ? (
        <div className="quiz-study-overlay">
          <div
            id="quiz-study-dialog"
            className="quiz-study-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="quiz-study-title"
            tabIndex={-1}
          >
            <p className="section-label">Incorrect — restudy this section</p>
            <h2 id="quiz-study-title" className="quiz-study-heading">
              {question.studyRef}
            </h2>
            <p className="quiz-study-kicker">{studySection.title}</p>
            <p className="quiz-explanation">{question.explanation}</p>
            <div className="quiz-study-body">{studySection.body}</div>
            <button type="button" className="primary-btn" onClick={onNext}>
              {state.queue.length ? "Got it — next question" : "Got it — see results"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
