export const MASTERY_STREAK = 2;

export type QuizChoice = {
  letter: string;
  text: string;
};

export type QuizQuestion = {
  id: number;
  module: string;
  prompt: string;
  choices: QuizChoice[];
  answer: string;
  explanation: string;
  /** Optional lesson shown before the question so the quiz can teach, not just test. */
  lesson?: string;
  /** Study-guide section key; the matching body opens after an incorrect answer. */
  studyRef?: string;
  /** When true, every listed answer letter must be selected and no others. */
  selectAll?: boolean;
};

export type QuizState = {
  streaks: Record<string, number>;
  mastered: number[];
  queue: number[];
};

export type AnswerResult = {
  state: QuizState;
  questionId: number;
  correct: boolean;
  masteredNow: boolean;
  streak: number;
  skipped?: boolean;
};

const LETTERS = ["A", "B", "C", "D", "E", "F"] as const;

export function answerLetters(answer: string): string[] {
  return [...new Set(answer.toUpperCase().match(/[A-F]/g) ?? [])].sort();
}

export function answersEqual(selected: string, answer: string): boolean {
  return answerLetters(selected).join("") === answerLetters(answer).join("");
}

export function isSelectAll(question: QuizQuestion): boolean {
  return question.selectAll === true || answerLetters(question.answer).length > 1;
}

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

/** Put a question back into the remaining deck, avoiding an immediate repeat when possible. */
export function insertIntoShuffle(
  queue: readonly number[],
  id: number,
  random: () => number = Math.random,
): number[] {
  if (queue.length === 0) {
    return [id];
  }
  const index = 1 + Math.floor(random() * queue.length);
  const next = [...queue];
  next.splice(index, 0, id);
  return next;
}

export function createInitialState(
  ids: readonly number[],
  random: () => number = Math.random,
): QuizState {
  return {
    streaks: Object.fromEntries(ids.map((id) => [String(id), 0])),
    mastered: [],
    queue: shuffle(ids, random),
  };
}

export function currentQuestionId(state: QuizState): number | null {
  return state.queue[0] ?? null;
}

export function isComplete(state: QuizState, total: number): boolean {
  return state.mastered.length >= total && state.queue.length === 0;
}

export function applyAnswer(
  state: QuizState,
  selectedLetter: string,
  questions: Map<number, QuizQuestion>,
  random: () => number = Math.random,
  masteryStreak: number = MASTERY_STREAK,
): AnswerResult {
  const questionId = state.queue[0];
  if (questionId == null) {
    return {
      state,
      questionId: -1,
      correct: false,
      masteredNow: false,
      streak: 0,
    };
  }

  const question = questions.get(questionId);
  if (!question) {
    throw new Error(`Unknown question ${questionId}`);
  }

  const rest = state.queue.slice(1);
  const correct = answersEqual(selectedLetter, question.answer);
  const streaks = { ...state.streaks };
  const key = String(questionId);
  let streak = streaks[key] ?? 0;
  const mastered = [...state.mastered];
  let masteredNow = false;
  const needed = Math.max(1, masteryStreak);

  if (correct) {
    streak += 1;
    streaks[key] = streak;
    if (streak >= needed) {
      masteredNow = true;
      if (!mastered.includes(questionId)) {
        mastered.push(questionId);
      }
    }
  } else {
    streak = 0;
    streaks[key] = 0;
  }

  const queue =
    masteredNow || mastered.includes(questionId)
      ? rest
      : insertIntoShuffle(rest, questionId, random);

  return {
    state: { streaks, mastered, queue },
    questionId,
    correct,
    masteredNow,
    streak,
  };
}

/** Reveal the answer and put the current question back in the remaining deck. */
export function skipQuestion(
  state: QuizState,
  random: () => number = Math.random,
): AnswerResult {
  const questionId = state.queue[0];
  if (questionId == null) {
    return {
      state,
      questionId: -1,
      correct: false,
      masteredNow: false,
      streak: 0,
      skipped: true,
    };
  }

  const rest = state.queue.slice(1);
  const streaks = { ...state.streaks, [String(questionId)]: 0 };
  return {
    state: {
      streaks,
      mastered: [...state.mastered],
      queue: insertIntoShuffle(rest, questionId, random),
    },
    questionId,
    correct: false,
    masteredNow: false,
    streak: 0,
    skipped: true,
  };
}

export type DisplayChoice = QuizChoice & { originalLetter: string };

export function displayChoices(
  choices: readonly QuizChoice[],
  random: () => number = Math.random,
  options: { remapLetters?: boolean } = {},
): DisplayChoice[] {
  if (options.remapLetters === false) {
    return choices.map((choice) => ({
      ...choice,
      originalLetter: choice.letter,
    }));
  }
  const shuffled = shuffle(choices, random);
  return shuffled.map((choice, index) => ({
    letter: LETTERS[index] ?? choice.letter,
    text: choice.text,
    originalLetter: choice.letter,
  }));
}

export function parseStoredState(
  raw: string | null,
  ids: readonly number[],
  masteryStreak: number = MASTERY_STREAK,
): QuizState | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<QuizState>;
    if (!parsed || !Array.isArray(parsed.queue) || !Array.isArray(parsed.mastered) || !parsed.streaks) {
      return null;
    }
    const needed = Math.max(1, masteryStreak);
    const known = new Set(ids);
    const mastered: number[] = [];
    const streaks: Record<string, number> = {};
    for (const id of ids) {
      const rawStreak = Number(parsed.streaks[String(id)]) || 0;
      const alreadyMastered = parsed.mastered.includes(id);
      if (alreadyMastered || rawStreak >= needed) {
        mastered.push(id);
        streaks[String(id)] = needed;
      } else {
        streaks[String(id)] = Math.max(0, Math.min(needed - 1, rawStreak));
      }
    }
    const masteredSet = new Set(mastered);
    const queue = parsed.queue.filter((id) => known.has(id) && !masteredSet.has(id));
    const missing = ids.filter((id) => !masteredSet.has(id) && !queue.includes(id));
    return {
      streaks,
      mastered,
      queue: [...queue, ...shuffle(missing)],
    };
  } catch {
    return null;
  }
}

export function loadQuizState(
  storageKey: string,
  ids: readonly number[],
  masteryStreak: number = MASTERY_STREAK,
): QuizState {
  if (typeof window === "undefined") {
    return createInitialState(ids, () => 0.5);
  }
  return (
    parseStoredState(window.localStorage.getItem(storageKey), ids, masteryStreak) ??
    createInitialState(ids)
  );
}

export function writeQuizState(storageKey: string, state: QuizState): void {
  window.localStorage.setItem(storageKey, JSON.stringify(state));
}

export function pendingStreakCount(
  state: QuizState,
  ids: readonly number[],
  masteryStreak: number = MASTERY_STREAK,
): number {
  const needed = Math.max(1, masteryStreak);
  if (needed <= 1) {
    return 0;
  }
  return ids.filter((id) => {
    if (state.mastered.includes(id)) {
      return false;
    }
    return (state.streaks[String(id)] ?? 0) === needed - 1;
  }).length;
}
