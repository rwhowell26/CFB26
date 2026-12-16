/** CFB 27 dynasty desk. Pure rules live here so the weekly traps stay testable. */

import {
  blankSeason,
  normalizeCoachMarks,
  normalizePlayoffs,
  normalizeRoster,
  normalizeRosterHistory,
  normalizeSeasons,
  normalizeTrophies,
  type CoachMark,
  type PlayoffYear,
  type RosterPlayer,
  type RosterSnapshot,
  type SeasonLog,
  type Trophy,
} from "./book";
import { teamById } from "./teams";

export const DYNASTY_SCHEMA_VERSION = 3;
export type { CoachMark, SeasonLog };
export const VISIT_CAP = 4;
export const HOURS_PER_PROSPECT = 50;
export const NIL_OFFER_MULTIPLE = 2;
export const BRIEF_LIMIT = 5;

export const POSITIONS = ["QB", "HB", "WR", "TE", "OL", "DL", "EDGE", "LB", "CB", "S", "K", "P", "ATH"] as const;

export const HOUR_ACTIONS = [
  { id: "none", label: "No hours", hours: 0, pitch: false },
  { id: "social", label: "Social · 5h", hours: 5, pitch: false },
  { id: "dm", label: "DM · 10h", hours: 10, pitch: false },
  { id: "family", label: "Family · 25h", hours: 25, pitch: false },
  { id: "soft", label: "Soft sell · 20h", hours: 20, pitch: true },
  { id: "sway", label: "Sway · 30h", hours: 30, pitch: true },
  { id: "hard", label: "Hard sell · 40h", hours: 40, pitch: true },
  { id: "house", label: "Send the house · 50h", hours: 50, pitch: false },
] as const;

export type HourAction = (typeof HOUR_ACTIONS)[number]["id"];
export type Stage = "open" | "top5" | "top3" | "verbal" | "hard" | "lost";
export type CoachRole = "HC" | "OC" | "DC";
export type Risk = "low" | "med" | "high";
export type GameResult = "win" | "loss" | "bye";
export type GameSite = "home" | "away" | "neutral";
export type Phase = "preseason" | "season" | "carousel" | "offseason";

export type DynastyStep = {
  id: string;
  label: string;
  phase: Phase;
  plays: boolean;
  note: string;
};

const SEASON_WEEKS: DynastyStep[] = Array.from({ length: 15 }, (_, week) => ({
  id: `w${week}`,
  label: week === 0 ? "Week 0" : `Week ${week}`,
  phase: "season",
  plays: true,
  note: "Recruiting NIL and facilities are open. Support staff is locked. Fifty hours on one prospect, four visits in the week.",
}));

const BOWL_WEEKS: DynastyStep[] = [1, 2, 3, 4].map((week) => ({
  id: `bowl${week}`,
  label: `Bowl week ${week}`,
  phase: "carousel" as const,
  plays: true,
  note:
    week === 1
      ? "Early signing day sits in bowl season. Coordinator hires are open. Support staff stays put."
      : "Recruiting runs through the bowls. Coordinator hires stay open.",
}));

export const STEPS: DynastyStep[] = [
  {
    id: "preseason",
    label: "Preseason",
    phase: "preseason",
    plays: false,
    note: "Scouting only. Hire staff and set facilities before they lock. The custom schedule locks after this, and offers open at Week 0.",
  },
  ...SEASON_WEEKS,
  {
    id: "ccg",
    label: "Conference title",
    phase: "carousel",
    plays: true,
    note: "Part with a coordinator this week if you are going to. The replacement is hired in bowl season.",
  },
  ...BOWL_WEEKS,
  {
    id: "portal",
    label: "Portal",
    phase: "offseason",
    plays: false,
    note: "The portal is a short board. Mark the transfers you want and the players who might leave.",
  },
  {
    id: "offseason",
    label: "Offseason",
    phase: "offseason",
    plays: false,
    note: "The budget refreshes at the end-of-season recap. Facility upgrades, roster NIL, and national signing day land here.",
  },
];

export const STAGE_LABEL: Record<Stage, string> = {
  open: "Open",
  top5: "Top 5",
  top3: "Top 3",
  verbal: "Verbal",
  hard: "Signed",
  lost: "Lost",
};

export type Recruit = {
  id: string;
  name: string;
  position: string;
  stars: number;
  stage: Stage;
  /** What the prospect expects, in Dynasty Points. */
  expected: number | null;
  /** Your current NIL offer. */
  offer: number | null;
  /** Highest offer you have put on them. Lowers do not walk this back. */
  peak: number;
  action: HourAction;
  visit: boolean;
  portal: boolean;
  note: string;
};

export type Keeper = {
  id: string;
  name: string;
  position: string;
  risk: Risk;
};

export type Goal = {
  id: string;
  text: string;
  done: boolean;
};

export type GameLog = {
  opponent: string;
  site: GameSite;
  result: GameResult | null;
  score: string;
};

export type DynastyState = {
  schemaVersion: number;
  school: string;
  coach: string;
  role: CoachRole;
  conference: string;
  season: number;
  step: number;
  /** Annual Dynasty Point budget. Null until you type it. */
  points: number | null;
  lastPoints: number | null;
  staff: number | null;
  facilities: number | null;
  rosterNil: number | null;
  /** Weekly recruiting-hour pool. Null skips the pool check. */
  weeklyHours: number | null;
  /** Scholarship spots you still have. Null skips the class-size check. */
  openSpots: number | null;
  recruits: Recruit[];
  keepers: Keeper[];
  goals: Goal[];
  games: Record<string, GameLog>;
  notes: string;
  /** Which season sheet is open. */
  bookIndex: number;
  seasons: SeasonLog[];
  coachMarks: CoachMark[];
  roster: RosterPlayer[];
  /** Players who left, with the school or the draft round. */
  departed: RosterPlayer[];
  rosterHistory: RosterSnapshot[];
  playoffs: PlayoffYear[];
  trophies: Trophy[];
};

export type BriefTone = "now" | "watch" | "clear";

export type Brief = {
  id: string;
  tone: BriefTone;
  text: string;
};

export type NilKind = "blank" | "even" | "under" | "bonus" | "below-floor" | "over-cap";

export type NilRead = {
  kind: NilKind;
  floor: number | null;
  max: number | null;
};

const HOUR_BY_ID = new Map(HOUR_ACTIONS.map((action) => [action.id, action]));

export function emptyDynasty(): DynastyState {
  return {
    schemaVersion: DYNASTY_SCHEMA_VERSION,
    school: "",
    coach: "",
    role: "HC",
    conference: "",
    season: 1,
    step: 0,
    points: null,
    lastPoints: null,
    staff: null,
    facilities: null,
    rosterNil: null,
    weeklyHours: null,
    openSpots: null,
    recruits: [],
    keepers: [],
    goals: [],
    games: {},
    notes: "",
    bookIndex: 0,
    seasons: [blankSeason()],
    coachMarks: [],
    roster: [],
    departed: [],
    rosterHistory: [],
    playoffs: [],
    trophies: [],
  };
}

export function stepAt(index: number): DynastyStep {
  const last = STEPS.length - 1;
  const i = Number.isInteger(index) ? Math.min(last, Math.max(0, index)) : 0;
  return STEPS[i];
}

export function isLastStep(index: number): boolean {
  return stepAt(index).id === STEPS[STEPS.length - 1].id && index >= STEPS.length - 1;
}

export function actionHours(action: HourAction): number {
  return HOUR_BY_ID.get(action)?.hours ?? 0;
}

export function isPitch(action: HourAction): boolean {
  return HOUR_BY_ID.get(action)?.pitch ?? false;
}

export function canPitch(stage: Stage): boolean {
  return stage === "top5" || stage === "top3" || stage === "verbal";
}

export function nilRead(recruit: Recruit): NilRead {
  const { expected, offer, peak } = recruit;
  if (offer === null || expected === null) return { kind: "blank", floor: null, max: null };
  const max = expected * NIL_OFFER_MULTIPLE;
  if (offer > max) return { kind: "over-cap", floor: Math.max(expected, peak), max };
  if (peak > expected && offer < peak) return { kind: "below-floor", floor: peak, max };
  if (offer < expected) return { kind: "under", floor: expected, max };
  if (offer > expected) return { kind: "bonus", floor: offer, max };
  return { kind: "even", floor: expected, max };
}

export function changeOffer(recruit: Recruit, offer: number | null): Recruit {
  if (offer === null) return { ...recruit, offer: null };
  return { ...recruit, offer, peak: Math.max(recruit.peak, offer) };
}

export function resetFloor(recruit: Recruit): Recruit {
  const peak =
    recruit.offer !== null && recruit.expected !== null && recruit.offer > recruit.expected ? recruit.offer : 0;
  return { ...recruit, peak };
}

function countsTowardBoard(recruit: Recruit): boolean {
  return recruit.stage !== "lost" && recruit.stage !== "hard";
}

export function offersOut(state: DynastyState): number {
  return state.recruits.reduce((sum, recruit) => {
    if (recruit.stage === "lost" || recruit.offer === null) return sum;
    return sum + recruit.offer;
  }, 0);
}

export function hoursUsed(state: DynastyState): number {
  return state.recruits.reduce((sum, recruit) => {
    if (!countsTowardBoard(recruit)) return sum;
    return sum + actionHours(recruit.action);
  }, 0);
}

export function visitsScheduled(state: DynastyState): number {
  return state.recruits.filter((recruit) => recruit.visit && countsTowardBoard(recruit)).length;
}

export function signedCount(state: DynastyState): number {
  return state.recruits.filter((recruit) => recruit.stage === "hard").length;
}

export function pointsLeft(state: DynastyState): number | null {
  if (state.points === null) return null;
  return state.points - (state.staff ?? 0) - (state.facilities ?? 0) - (state.rosterNil ?? 0) - offersOut(state);
}

export function seasonRecord(state: DynastyState): { wins: number; losses: number } {
  let wins = 0;
  let losses = 0;
  for (const game of Object.values(state.games)) {
    if (game.result === "win") wins += 1;
    if (game.result === "loss") losses += 1;
  }
  return { wins, losses };
}

export function phaseNote(state: DynastyState): string {
  const step = stepAt(state.step);
  if (state.role !== "HC" && step.phase === "preseason") {
    return "Scouting only. Offers open at Week 0. Staff and facilities are the head coach’s job.";
  }
  if (state.role !== "HC" && step.phase === "carousel") {
    return "The head coach runs the coordinator carousel. Your side of the ball still recruits through this window.";
  }
  return step.note;
}

export function boardOrder(state: DynastyState): Recruit[] {
  const portalFirst = stepAt(state.step).id === "portal";
  return [...state.recruits].sort((a, b) => rankRecruit(a, portalFirst) - rankRecruit(b, portalFirst) || b.stars - a.stars || a.name.localeCompare(b.name));
}

function rankRecruit(recruit: Recruit, portalFirst: boolean): number {
  if (recruit.stage === "lost") return 100;
  if (recruit.stage === "hard") return 80;
  if (portalFirst && recruit.portal) return 0;
  if (recruit.stage === "verbal") return 10;
  if (recruit.stage === "top3") return 11;
  if (recruit.stage === "top5") return 12;
  return 13;
}

function nameList(names: string[]): string {
  if (names.length <= 3) return names.join(", ");
  return `${names.slice(0, 2).join(", ")}, and ${names.length - 2} more`;
}

export function weekBrief(state: DynastyState): Brief[] {
  const step = stepAt(state.step);
  const items: Brief[] = [];

  if (state.school.trim() === "") {
    items.push({ id: "school", tone: "now", text: "Name the school. Everything else can wait." });
  }

  if (state.points === null && state.school.trim() !== "") {
    items.push({
      id: "budget",
      tone: "now",
      text: "Enter this year's Dynasty Points. They reset at the end-of-season recap.",
    });
  }

  if (step.phase === "preseason") {
    const early = state.recruits.filter((recruit) => recruit.stage !== "lost" && (recruit.offer ?? 0) > 0);
    if (early.length > 0) {
      items.push({
        id: "early-offers",
        tone: "now",
        text: `Offers open at Week 0. Hold the number on ${nameList(early.map((recruit) => recruit.name))}.`,
      });
    }
  }

  const visits = visitsScheduled(state);
  if (visits > VISIT_CAP) {
    items.push({
      id: "visits",
      tone: "now",
      text: `${visits} visits are marked. A week allows ${VISIT_CAP}.`,
    });
  }

  const used = hoursUsed(state);
  if (state.weeklyHours !== null && used > state.weeklyHours) {
    items.push({
      id: "hours",
      tone: "now",
      text: `${used} hours are assigned and the pool is ${state.weeklyHours}.`,
    });
  }

  const badPitch = state.recruits.filter(
    (recruit) => isPitch(recruit.action) && !canPitch(recruit.stage) && countsTowardBoard(recruit),
  );
  if (badPitch.length > 0) {
    items.push({
      id: "early-pitch",
      tone: "now",
      text: `A sell waits for the top 5. ${nameList(badPitch.map((recruit) => recruit.name))} ${badPitch.length === 1 ? "is still outside it" : "are still outside it"}.`,
    });
  }

  const below = state.recruits.filter((recruit) => recruit.stage !== "lost" && nilRead(recruit).kind === "below-floor");
  if (below.length > 0) {
    items.push({
      id: "floor",
      tone: "now",
      text: `${nameList(below.map((recruit) => recruit.name))} ${below.length === 1 ? "is" : "are"} under the NIL floor you already set.`,
    });
  }

  const over = state.recruits.filter((recruit) => recruit.stage !== "lost" && nilRead(recruit).kind === "over-cap");
  if (over.length > 0) {
    items.push({
      id: "cap",
      tone: "now",
      text: `${nameList(over.map((recruit) => recruit.name))} ${over.length === 1 ? "is" : "are"} above the 2× NIL cap.`,
    });
  }

  if (state.openSpots !== null && signedCount(state) > state.openSpots) {
    items.push({
      id: "spots",
      tone: "now",
      text: `${signedCount(state)} signed and ${state.openSpots} open ${state.openSpots === 1 ? "spot" : "spots"}.`,
    });
  }

  const needPitch = state.recruits.filter(
    (recruit) => (recruit.stage === "top5" || recruit.stage === "top3") && !isPitch(recruit.action) && recruit.action !== "house",
  );
  if (needPitch.length > 0) {
    items.push({
      id: "pitch",
      tone: "watch",
        text: `In the top 5 without a pitch: ${nameList(needPitch.map((recruit) => recruit.name))}. Soft sell, sway, or hard sell is the close.`,
    });
  }

  const verbals = state.recruits.filter((recruit) => recruit.stage === "verbal");
  if (verbals.length > 0) {
    items.push({
      id: "verbals",
      tone: "watch",
      text: `${nameList(verbals.map((recruit) => recruit.name))} ${verbals.length === 1 ? "has a verbal" : "have verbals"}. Another school can still flip them before signing day.`,
    });
  }

  const flights = state.keepers.filter((keeper) => keeper.risk === "high" && keeper.name.trim() !== "");
  if (flights.length > 0 && step.phase === "offseason") {
    items.push({
      id: "flights",
      tone: "watch",
      text: `Flight risk: ${nameList(flights.map((keeper) => keeper.name))}. Roster NIL is what keeps them.`,
    });
  }

  const openGoals = state.goals.filter((goal) => !goal.done && goal.text.trim() !== "");
  if (openGoals.length > 0 && (step.phase === "carousel" || step.phase === "offseason")) {
    items.push({
      id: "goals",
      tone: "watch",
      text: `${openGoals.length} athletic director ${openGoals.length === 1 ? "goal is" : "goals are"} still open.`,
    });
  }

  const chosen = items.slice(0, BRIEF_LIMIT);
  if (items.length > BRIEF_LIMIT) {
    const extra = items.length - BRIEF_LIMIT;
    chosen.push({
      id: "more",
      tone: "watch",
      text: `${extra} more ${extra === 1 ? "item is" : "items are"} on the board.`,
    });
  }
  if (chosen.length === 0) {
    if (step.phase === "preseason" && state.recruits.length === 0) {
      return [{ id: "scout", tone: "clear", text: "Add anyone you're scouting. Offers open at Week 0." }];
    }
    return [
      {
        id: "clear",
        tone: "clear",
        text: step.plays ? "Nothing to fix. Play the game." : "Nothing else to set this week.",
      },
    ];
  }
  return chosen;
}

export function addRecruit(
  state: DynastyState,
  input: { name: string; position?: string; stars?: number; portal?: boolean; id?: string },
): DynastyState {
  const name = input.name.trim();
  if (name === "") return state;
  const recruit: Recruit = {
    id: input.id ?? crypto.randomUUID(),
    name,
    position: input.position?.trim() || "ATH",
    stars: clampStars(input.stars ?? 4),
    stage: "open",
    expected: null,
    offer: null,
    peak: 0,
    action: "none",
    visit: false,
    portal: input.portal ?? false,
    note: "",
  };
  return { ...state, recruits: [...state.recruits, recruit] };
}

export function updateRecruit(state: DynastyState, id: string, recipe: (recruit: Recruit) => Recruit): DynastyState {
  return {
    ...state,
    recruits: state.recruits.map((recruit) => (recruit.id === id ? recipe(recruit) : recruit)),
  };
}

export function removeRecruit(state: DynastyState, id: string): DynastyState {
  return { ...state, recruits: state.recruits.filter((recruit) => recruit.id !== id) };
}

function clearWeek(recruit: Recruit): Recruit {
  return { ...recruit, action: "none", visit: false };
}

export function advanceWeek(state: DynastyState): DynastyState {
  if (state.step >= STEPS.length - 1) return state;
  return {
    ...state,
    step: state.step + 1,
    recruits: state.recruits.map(clearWeek),
  };
}

export function retreatWeek(state: DynastyState): DynastyState {
  if (state.step <= 0) return state;
  return { ...state, step: state.step - 1 };
}

export function goToStep(state: DynastyState, step: number): DynastyState {
  const next = stepAt(step);
  const index = STEPS.findIndex((item) => item.id === next.id);
  if (index === state.step) return state;
  if (index > state.step) {
    return { ...state, step: index, recruits: state.recruits.map(clearWeek) };
  }
  return { ...state, step: index };
}

export function startNextSeason(state: DynastyState): DynastyState {
  return {
    ...state,
    schemaVersion: DYNASTY_SCHEMA_VERSION,
    season: Math.min(30, state.season + 1),
    step: 0,
    lastPoints: state.points,
    points: null,
    staff: null,
    facilities: null,
    rosterNil: null,
    recruits: state.recruits
      .filter((recruit) => recruit.stage !== "hard" && recruit.stage !== "lost")
      .map((recruit) => clearWeek({ ...recruit, portal: false })),
    goals: state.goals.map((goal) => ({ ...goal, done: false })),
    games: {},
  };
}

export function setGame(state: DynastyState, patch: Partial<GameLog>): DynastyState {
  const id = stepAt(state.step).id;
  const prev = state.games[id] ?? { opponent: "", site: "home" as const, result: null, score: "" };
  return { ...state, games: { ...state.games, [id]: { ...prev, ...patch } } };
}

export function addKeeper(state: DynastyState, input: { name: string; position?: string; id?: string }): DynastyState {
  const name = input.name.trim();
  if (name === "") return state;
  const keeper: Keeper = {
    id: input.id ?? crypto.randomUUID(),
    name,
    position: input.position?.trim() || "ATH",
    risk: "high",
  };
  return { ...state, keepers: [...state.keepers, keeper] };
}

export function updateKeeper(state: DynastyState, id: string, recipe: (keeper: Keeper) => Keeper): DynastyState {
  return { ...state, keepers: state.keepers.map((keeper) => (keeper.id === id ? recipe(keeper) : keeper)) };
}

export function removeKeeper(state: DynastyState, id: string): DynastyState {
  return { ...state, keepers: state.keepers.filter((keeper) => keeper.id !== id) };
}

export function addGoal(state: DynastyState, text: string, id = crypto.randomUUID()): DynastyState {
  const trimmed = text.trim();
  if (trimmed === "") return state;
  return { ...state, goals: [...state.goals, { id, text: trimmed, done: false }] };
}

export function updateGoal(state: DynastyState, id: string, recipe: (goal: Goal) => Goal): DynastyState {
  return { ...state, goals: state.goals.map((goal) => (goal.id === id ? recipe(goal) : goal)) };
}

export function removeGoal(state: DynastyState, id: string): DynastyState {
  return { ...state, goals: state.goals.filter((goal) => goal.id !== id) };
}

export function parseOptionalInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value > 100_000) return null;
  return value;
}

export function exportDynastyJson(state: DynastyState): string {
  return JSON.stringify(state, null, 2);
}

export function importDynastyJson(raw: string): DynastyState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("That file isn't a dynasty backup.");
  }
  if (!parsed || typeof parsed !== "object" || !Array.isArray((parsed as { recruits?: unknown }).recruits)) {
    throw new Error("That file isn't a dynasty backup.");
  }
  return normalizeDynasty(parsed);
}

export function normalizeDynasty(input: unknown): DynastyState {
  const base = emptyDynasty();
  if (!input || typeof input !== "object") return base;
  const raw = input as Partial<Record<keyof DynastyState, unknown>>;
  const games: Record<string, GameLog> = {};
  if (raw.games && typeof raw.games === "object") {
    for (const [id, value] of Object.entries(raw.games as Record<string, unknown>)) {
      if (!STEPS.some((step) => step.id === id) || !value || typeof value !== "object") continue;
      const game = value as Partial<GameLog>;
      games[id] = {
        opponent: text(game.opponent),
        site: game.site === "away" || game.site === "neutral" ? game.site : "home",
        result: game.result === "win" || game.result === "loss" || game.result === "bye" ? game.result : null,
        score: text(game.score),
      };
    }
  }
  const savedRole: CoachRole = raw.role === "OC" || raw.role === "DC" ? raw.role : "HC";
  const hadSeasons = Array.isArray(raw.seasons) && raw.seasons.length > 0;
  let seasons = normalizeSeasons(raw.seasons, text(raw.school));
  if (!hadSeasons) seasons = [{ ...seasons[0], role: savedRole }];
  const bookIndex = clamp(numberOr(raw.bookIndex, 0), 0, Math.max(0, seasons.length - 1));
  const active = seasons[bookIndex];
  const activeTeam = active ? teamById(active.teamId) : null;
  return {
    schemaVersion: DYNASTY_SCHEMA_VERSION,
    school: activeTeam ? activeTeam.name : text(raw.school),
    coach: text(raw.coach),
    role: active?.role ?? savedRole,
    conference: activeTeam ? activeTeam.conference : text(raw.conference),
    season: clamp(numberOr(raw.season, 1), 1, 30),
    step: STEPS.findIndex((step) => step.id === stepAt(numberOr(raw.step, 0)).id),
    points: optionalInt(raw.points),
    lastPoints: optionalInt(raw.lastPoints),
    staff: optionalInt(raw.staff),
    facilities: optionalInt(raw.facilities),
    rosterNil: optionalInt(raw.rosterNil),
    weeklyHours: optionalInt(raw.weeklyHours),
    openSpots: optionalInt(raw.openSpots),
    recruits: Array.isArray(raw.recruits) ? raw.recruits.map(normalizeRecruit).filter((recruit) => recruit.name !== "") : [],
    keepers: Array.isArray(raw.keepers) ? raw.keepers.map(normalizeKeeper).filter((keeper) => keeper.name !== "") : [],
    goals: Array.isArray(raw.goals) ? raw.goals.map(normalizeGoal).filter((goal) => goal.text !== "") : [],
    games,
    notes: text(raw.notes),
    bookIndex,
    seasons,
    coachMarks: normalizeCoachMarks(raw.coachMarks),
    roster: normalizeRoster(raw.roster),
    departed: normalizeRoster(raw.departed),
    rosterHistory: normalizeRosterHistory(raw.rosterHistory),
    playoffs: normalizePlayoffs(raw.playoffs),
    trophies: normalizeTrophies(raw.trophies),
  };
}

function normalizeRecruit(input: unknown): Recruit {
  const raw = (input ?? {}) as Partial<Recruit>;
  const action = HOUR_ACTIONS.some((item) => item.id === raw.action) ? (raw.action as HourAction) : "none";
  const stage = isStage(raw.stage) ? raw.stage : "open";
  return {
    id: text(raw.id) || crypto.randomUUID(),
    name: text(raw.name),
    position: text(raw.position) || "ATH",
    stars: clampStars(typeof raw.stars === "number" ? raw.stars : 4),
    stage,
    expected: optionalInt(raw.expected),
    offer: optionalInt(raw.offer),
    peak: Math.max(0, optionalInt(raw.peak) ?? 0),
    action,
    visit: raw.visit === true,
    portal: raw.portal === true,
    note: text(raw.note),
  };
}

function normalizeKeeper(input: unknown): Keeper {
  const raw = (input ?? {}) as Partial<Keeper>;
  return {
    id: text(raw.id) || crypto.randomUUID(),
    name: text(raw.name),
    position: text(raw.position) || "ATH",
    risk: raw.risk === "low" || raw.risk === "med" || raw.risk === "high" ? raw.risk : "high",
  };
}

function normalizeGoal(input: unknown): Goal {
  const raw = (input ?? {}) as Partial<Goal>;
  return {
    id: text(raw.id) || crypto.randomUUID(),
    text: text(raw.text),
    done: raw.done === true,
  };
}

function isStage(value: unknown): value is Stage {
  return value === "open" || value === "top5" || value === "top3" || value === "verbal" || value === "hard" || value === "lost";
}

function clampStars(value: number): number {
  if (!Number.isInteger(value)) return 4;
  return clamp(value, 1, 5);
}

function optionalInt(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > 100_000) return null;
  return value;
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isInteger(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}
