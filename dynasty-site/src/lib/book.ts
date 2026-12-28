/** Blank season book in the shape of the old dynasty sheet. No prior results live here. */

import type { CoachRole, DynastyState } from "./dynasty";
import { chartPosition, nextDepth, numberDepth } from "./depth-chart";
import { CONFERENCES, teamById, TEAMS, type CollegeTeam } from "./teams";

export type GameSiteMark = "" | "vs" | "at";
export type GameMark = "" | "W" | "L";

export type BookGame = {
  id: string;
  label: string;
  site: GameSiteMark;
  date: string;
  /** FBS team id, or "bye". */
  opponentId: string;
  opponent: string;
  opponentCoach: string;
  score: string;
  result: GameMark;
  conference: boolean;
};

export type DepthSlot = {
  id: string;
  position: string;
  number: string;
  name: string;
};

export type SeasonLeader = {
  id: string;
  category: string;
  player: string;
  value: string;
  scope: string;
};

export type SeasonRecord = {
  id: string;
  label: string;
  player: string;
  value: string;
};

/** none: redshirt still available. used: already burned. this-year: sitting this season. */
export type RedshirtMark = "none" | "used" | "this-year";

export type RosterPlayer = {
  id: string;
  position: string;
  name: string;
  nil: string;
  overall: string;
  /**
   * Seasons left after this one. This year is not included.
   * 0 means this season is his last, unless he is redshirting.
   * Null until you set it.
   */
  seasonsLeft: number | null;
  redshirt: RedshirtMark;
  /** 1 is the starter at this position. */
  depth: number;
  /** Joins the roster only when the season rolls. */
  committedNext: boolean;
  portal: boolean;
  /** School a portal player transferred from. */
  fromSchool: string;
  /** Year the player joins, for the recruiting class. */
  classYear: number | null;
  departure: Departure | null;
};

export type Departure = { kind: "school"; school: string } | { kind: "draft"; round: string } | { kind: "undrafted" };

export type DraftChoice = { playerId: string; drafted: boolean; round: string };

const DRAFT_ROUND_NUMBERS = new Set(["1", "2", "3", "4", "5", "6", "7"]);

/** Zero seasons after this one, and this year counts. A redshirt year is not his last. */
export function isLastSeason(player: Pick<RosterPlayer, "seasonsLeft" | "redshirt">): boolean {
  return player.seasonsLeft === 0 && player.redshirt !== "this-year";
}

/** Short note for a years-remaining value. Empty when the number needs no extra reading. */
export function eligibilityNote(player: Pick<RosterPlayer, "seasonsLeft" | "redshirt">): string {
  if (player.redshirt === "this-year") return "Redshirting · this year does not count";
  if (player.seasonsLeft === 0) return "Last year";
  if (player.redshirt === "used") return "Redshirt used";
  return "";
}

/** Years remaining after this season, for lists that have no input. */
export function eligibilityText(player: Pick<RosterPlayer, "seasonsLeft" | "redshirt">): string {
  const note = eligibilityNote(player);
  if (player.redshirt === "this-year") {
    const count = player.seasonsLeft == null ? "" : `${player.seasonsLeft} after this year · `;
    return `${count}${note}`;
  }
  if (player.seasonsLeft == null) return note;
  if (player.seasonsLeft === 0) return "Last year";
  const count = `${player.seasonsLeft} after this year`;
  return note ? `${count} · ${note}` : count;
}

export type RosterSnapshot = {
  year: number;
  players: RosterPlayer[];
};

export type PlayoffGame = {
  id: string;
  round: string;
  seedA: string;
  teamA: string;
  scoreA: string;
  seedB: string;
  teamB: string;
  scoreB: string;
};

export type PlayoffYear = {
  id: string;
  year: number;
  games: PlayoffGame[];
};

export type TrophyKind = "national" | "conference" | "division" | "bowl" | "heisman" | "award";

export type Trophy = {
  id: string;
  year: number;
  kind: TrophyKind;
  title: string;
  player: string;
};

export type SeasonAward = {
  id: string;
  honor: string;
  player: string;
};

export type SeasonStats = {
  rank: string;
  yards: string;
  passing: string;
  rushing: string;
  ppg: string;
  passTd: string;
  rushTd: string;
  sacks: string;
  fumbles: string;
  interceptions: string;
  pointsAllowed: string;
};

export type SeasonLog = {
  id: string;
  year: number;
  teamId: string;
  role: CoachRole;
  games: BookGame[];
  stats: SeasonStats;
  leaders: SeasonLeader[];
  records: SeasonRecord[];
  awards: SeasonAward[];
  hc: string;
  oc: string;
  dc: string;
  hcNext: string;
  ocNext: string;
  dcNext: string;
  offense: DepthSlot[];
  defense: DepthSlot[];
};

export type CoachMark = {
  id: string;
  name: string;
  school: string;
  wins: number;
  losses: number;
};

export type RecordLine = {
  name: string;
  wins: number;
  losses: number;
  primary: string;
};

export type RecordColumn = {
  conference: string;
  wins: number;
  losses: number;
  schools: RecordLine[];
};

const SCHEDULE: { id: string; label: string }[] = [
  ...Array.from({ length: 14 }, (_, index) => ({ id: `w${index + 1}`, label: `Week ${index + 1}` })),
  { id: "ccg", label: "Conference Championship" },
  { id: "cfp1", label: "CFP Round One" },
  { id: "cfp2", label: "CFP Quarterfinal" },
  { id: "cfp3", label: "CFP Semifinal" },
  { id: "cfp4", label: "CFP National Championship" },
];

const OFFENSE: [string, string][] = [
  ["qb", "QB"],
  ["hb1", "HB"],
  ["hb2", ""],
  ["hb3", ""],
  ["wr1", "WR"],
  ["wr2", ""],
  ["wr3", ""],
  ["wr4", ""],
  ["wr5", ""],
  ["te", "TE"],
  ["lt", "LT"],
  ["lg", "LG"],
  ["c", "C"],
  ["rg", "RG"],
  ["rt", "RT"],
];

const DEFENSE: [string, string][] = [
  ["le1", "LE"],
  ["le2", ""],
  ["re", "RE"],
  ["dt1", "DT"],
  ["dt2", ""],
  ["dt3", ""],
  ["lolb", "Sam"],
  ["mlb", "Mike"],
  ["rolb", "Will"],
  ["cb1", "CB"],
  ["cb2", ""],
  ["cb3", ""],
  ["fs", "FS"],
  ["ss", "SS"],
  ["k", "K"],
  ["p", "P"],
];

const LEADERS: [string, string][] = [
  ["pass", "Passing Yds (Season)"],
  ["rush", "Rushing Yds (Season)"],
  ["recv", "Receiving Yds (Season)"],
  ["rec", "Receptions (Season)"],
  ["rushtd", "Rushing TDs (Season)"],
];

const HONORS = [
  "Doak Walker",
  "1st Team All-American",
  "1st Team All-Conference",
  "2nd Team All-Conference",
  "All-Freshman",
];

const FIRST_YEAR = 2027;

export function blankSeason(year = FIRST_YEAR, id = "season-1"): SeasonLog {
  return {
    id,
    year,
    teamId: "",
    role: "HC",
    games: SCHEDULE.map((row) => ({
      id: `${id}-${row.id}`,
      label: row.label,
      site: "",
      date: "",
      opponentId: "",
      opponent: "",
      opponentCoach: "",
      score: "",
      result: "",
      conference: false,
    })),
    stats: {
      rank: "",
      yards: "",
      passing: "",
      rushing: "",
      ppg: "",
      passTd: "",
      rushTd: "",
      sacks: "",
      fumbles: "",
      interceptions: "",
      pointsAllowed: "",
    },
    leaders: LEADERS.map(([slot, category]) => ({
      id: `${id}-${slot}`,
      category,
      player: "",
      value: "",
      scope: "",
    })),
    records: [{ id: `${id}-record-1`, label: "", player: "", value: "" }],
    awards: [],
    hc: "",
    oc: "",
    dc: "",
    hcNext: "",
    ocNext: "",
    dcNext: "",
    offense: OFFENSE.map(([slot, position]) => ({ id: `${id}-o-${slot}`, position, number: "", name: "" })),
    defense: DEFENSE.map(([slot, position]) => ({ id: `${id}-d-${slot}`, position, number: "", name: "" })),
  };
}

export function blankCoach(id = ""): CoachMark {
  return { id, name: "", school: "", wins: 0, losses: 0 };
}

export type Mark = { wins: number; losses: number };

export function seasonMark(season: SeasonLog): { overall: Mark; conference: Mark } {
  const overall = { wins: 0, losses: 0 };
  const conference = { wins: 0, losses: 0 };
  for (const game of season.games) {
    if (isBye(game) || (game.result !== "W" && game.result !== "L")) continue;
    const bucket = game.result === "W" ? "wins" : "losses";
    overall[bucket] += 1;
    if (game.conference) conference[bucket] += 1;
  }
  return { overall, conference };
}

export function formatMark(mark: Mark): string {
  return `${mark.wins}-${mark.losses}`;
}

export function seasonTitle(season: SeasonLog): string {
  const team = teamById(season.teamId);
  const mark = seasonMark(season);
  const name = team?.full ?? "Select a team";
  return `${name} (${formatMark(mark.overall)}) (${formatMark(mark.conference)}) ${season.role}`;
}

export function seasonCoachName(season: SeasonLog): string {
  if (season.role === "OC") return season.oc;
  if (season.role === "DC") return season.dc;
  return season.hc;
}

/** Team, record, coach, and year for the first tab. */
export function seasonHeader(season: SeasonLog): { team: string; record: string; coach: string; year: number } {
  const team = teamById(season.teamId);
  return {
    team: team?.full ?? "Select a team",
    record: formatMark(seasonMark(season).overall),
    coach: seasonCoachName(season),
    year: season.year,
  };
}

export function addRecruit(state: DynastyState, position: string, kind: "high-school" | "portal"): DynastyState {
  const year = state.seasons[state.seasons.length - 1]?.year ?? FIRST_YEAR;
  const player: RosterPlayer = {
    id: crypto.randomUUID(),
    position,
    name: "",
    nil: "",
    overall: "",
    seasonsLeft: null,
    redshirt: "none",
    depth: nextDepth(
      state.roster.filter((item) => item.committedNext),
      position,
    ),
    committedNext: true,
    portal: kind === "portal",
    fromSchool: "",
    classYear: year + 1,
    departure: null,
  };
  return { ...state, roster: [...state.roster, player] };
}

export function markDeparture(state: DynastyState, playerId: string, departure: Departure): DynastyState {
  const live = state.roster.find((player) => player.id === playerId);
  if (live) {
    const gone = { ...live, departure, committedNext: false };
    return {
      ...state,
      roster: state.roster.filter((player) => player.id !== playerId),
      departed: upsertPlayer(state.departed, gone),
    };
  }
  const prior = state.rosterHistory.flatMap((snapshot) => snapshot.players).find((player) => player.id === playerId);
  if (!prior) return state;
  const gone = { ...prior, departure, committedNext: false };
  const rosterHistory = state.rosterHistory.map((snapshot) => ({
    ...snapshot,
    players: snapshot.players.map((player) => (player.id === playerId ? { ...player, departure } : player)),
  }));
  return { ...state, rosterHistory, departed: upsertPlayer(state.departed, gone) };
}

export function patchPlayerStory(state: DynastyState, playerId: string, recipe: (player: RosterPlayer) => RosterPlayer): DynastyState {
  const map = (player: RosterPlayer) => (player.id === playerId ? recipe(player) : player);
  return {
    ...state,
    roster: state.roster.map(map),
    departed: state.departed.map(map),
    rosterHistory: state.rosterHistory.map((snapshot) => ({ ...snapshot, players: snapshot.players.map(map) })),
  };
}

export function playerOrigin(player: RosterPlayer): string {
  if (player.portal) return player.fromSchool ? `Portal from ${player.fromSchool}` : "Transfer portal";
  if (player.classYear != null) return "High school";
  return "";
}

export function playerHappened(player: RosterPlayer): string {
  if (player.departure?.kind === "draft") return `Drafted, round ${player.departure.round}`;
  if (player.departure?.kind === "school") return player.departure.school ? `Transferred to ${player.departure.school}` : "Transferred";
  if (player.departure?.kind === "undrafted") return "Not drafted";
  if (player.committedNext) return "Committed";
  return "On the roster";
}

export type RecruitingClass = { key: string; title: string; players: RosterPlayer[] };

/** Recruiting classes, plus players who left without a class year. */
export function recruitingBoard(state: DynastyState): RecruitingClass[] {
  const seen = new Set<string>();
  const players: RosterPlayer[] = [];
  const take = (player: RosterPlayer) => {
    if (seen.has(player.id)) return;
    if (player.classYear == null && !player.departure) return;
    seen.add(player.id);
    players.push(player);
  };
  for (const player of state.departed) take(player);
  for (const player of state.roster) take(player);
  for (const snapshot of state.rosterHistory) {
    for (const player of snapshot.players) take(player);
  }
  const classes = new Map<number, RosterPlayer[]>();
  const left: RosterPlayer[] = [];
  for (const player of players) {
    if (player.classYear == null) {
      left.push(player);
      continue;
    }
    const list = classes.get(player.classYear) ?? [];
    list.push(player);
    classes.set(player.classYear, list);
  }
  const board = [...classes.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([year, list]) => ({
      key: `class-${year}`,
      title: `${year} recruiting class`,
      players: [...list].sort((a, b) => a.name.localeCompare(b.name) || a.position.localeCompare(b.position)),
    }));
  if (left.length > 0) {
    board.push({
      key: "left",
      title: "Left the program",
      players: [...left].sort((a, b) => a.name.localeCompare(b.name)),
    });
  }
  return board;
}

function upsertPlayer(players: RosterPlayer[], player: RosterPlayer): RosterPlayer[] {
  const rest = players.filter((item) => item.id !== player.id);
  return [...rest, player];
}

export function recordBoard(seasons: SeasonLog[]): RecordColumn[] {
  const columns = new Map<string, RecordColumn>();
  for (const conference of CONFERENCES) {
    columns.set(conference, { conference, wins: 0, losses: 0, schools: [] });
  }
  const other: RecordColumn = { conference: "Other", wins: 0, losses: 0, schools: [] };
  const lines = new Map<string, RecordLine & { conference: string }>();

  for (const season of seasons) {
    for (const game of season.games) {
      if (isBye(game) || (game.result !== "W" && game.result !== "L")) continue;
      const opponent = game.opponent.trim();
      if (opponent === "") continue;
      const team =
        game.opponentId && game.opponentId !== "bye" ? (teamById(game.opponentId) ?? matchTeam(opponent)) : matchTeam(opponent);
      const conference = team?.conference ?? "Other";
      const key = team ? team.id : opponent.toLowerCase();
      const line = lines.get(key) ?? {
        conference,
        name: team?.name ?? opponent,
        wins: 0,
        losses: 0,
        primary: team?.primary ?? "#5c6b62",
      };
      if (game.result === "W") line.wins += 1;
      else line.losses += 1;
      lines.set(key, line);
    }
  }

  for (const line of lines.values()) {
    const column = line.conference === "Other" ? other : (columns.get(line.conference) ?? other);
    column.wins += line.wins;
    column.losses += line.losses;
    column.schools.push({ name: line.name, wins: line.wins, losses: line.losses, primary: line.primary });
  }
  for (const column of columns.values()) {
    column.schools.sort((a, b) => a.name.localeCompare(b.name));
  }
  other.schools.sort((a, b) => a.name.localeCompare(b.name));
  return [...columns.values(), ...(other.schools.length > 0 ? [other] : [])];
}

export type TreeRow = {
  role: "HC" | "OC" | "DC";
  cells: { name: string; post: string }[];
};

export function coachingTree(seasons: SeasonLog[]): { years: number[]; rows: TreeRow[] } {
  const years = seasons.map((season) => season.year);
  const rows: TreeRow[] = (["HC", "OC", "DC"] as const).map((role) => ({
    role,
    cells: seasons.map((season) => staffCell(season, role)),
  }));
  return { years, rows };
}

export function teamVars(team: CollegeTeam | null): Record<string, string> {
  const palette = teamPalette(team);
  return {
    "--turf": palette.primary,
    "--turf-deep": palette.deep,
    "--team-ink": palette.ink,
    "--page-text": palette.ink,
    "--team-accent": palette.accent,
  };
}

export function teamPalette(team: CollegeTeam | null): { primary: string; deep: string; ink: string; accent: string } {
  if (!team) {
    const primary = "#1f6b45";
    return { primary, deep: "#0f3d28", ink: readableOn(primary, "#c4a574"), accent: "#c4a574" };
  }
  const primary = readableBrand(team.primary, team.secondary);
  const accent = paint(team.secondary) ?? primary;
  return {
    primary,
    deep: mix(primary, "#0c1410", 0.45),
    ink: readableOn(primary, accent),
    accent,
  };
}

/** Full opponent colors for a schedule row. Not a tint. */
export function schedulePaint(team: CollegeTeam): { background: string; color: string } {
  const primary = paint(team.primary) ?? "#1f6b45";
  const secondary = paint(team.secondary) ?? "#14201a";
  const background = nearWhite(primary) ? (nearWhite(secondary) ? "#1f6b45" : secondary) : primary;
  const preferred = background === primary ? secondary : primary;
  return { background, color: readableOn(background, preferred) };
}

export function matchTeam(opponent: string): CollegeTeam | null {
  const cleaned = opponent.trim().replace(/^#?\d+\s+/, "").toLowerCase();
  if (cleaned === "" || cleaned.startsWith("bye")) return null;
  return (
    TEAMS.find((team) => team.full.toLowerCase() === cleaned || team.name.toLowerCase() === cleaned) ?? null
  );
}

export function teamIdForName(name: string): string {
  return matchTeam(name)?.id ?? "";
}

/** Players whose current season is their last, so the next roster will not include them. */
export function playersOutOfEligibility(players: RosterPlayer[]): RosterPlayer[] {
  return players.filter((player) => !player.committedNext && outOfEligibility(player));
}

export function addBookSeason(state: DynastyState, marks: DraftChoice[] = []): DynastyState {
  const closed = state.seasons[state.seasons.length - 1] ?? state.seasons[state.bookIndex];
  const year = closed?.year ?? FIRST_YEAR;
  const played = state.roster.filter((player) => !player.committedNext);
  const finished = played.filter((player) => outOfEligibility(player));
  const snapshot: RosterSnapshot = {
    year,
    players: played.map((player) => (outOfEligibility(player) ? withExit(player, marks) : { ...player })),
  };
  const roster = state.roster.flatMap((player) => (player.committedNext ? [{ ...player, committedNext: false }] : agePlayer(player)));
  const departed = finished.reduce((list, player) => upsertPlayer(list, withExit(player, marks)), state.departed);
  const rosterHistory = [...state.rosterHistory.filter((item) => item.year !== year), snapshot].sort((a, b) => a.year - b.year);
  const last = state.seasons[state.seasons.length - 1];
  const nextYear = last ? Math.min(2100, last.year + 1) : FIRST_YEAR;
  const season = blankSeason(nextYear, crypto.randomUUID());
  if (closed) {
    season.teamId = closed.teamId;
    season.role = closed.role;
  }
  return focusSeason({ ...state, roster, departed, rosterHistory, seasons: [...state.seasons, season] }, state.seasons.length);
}

/** Years remaining count seasons after this one, so 0 is the last season unless he is redshirting. */
function outOfEligibility(player: RosterPlayer): boolean {
  return player.redshirt !== "this-year" && player.seasonsLeft === 0;
}

function withExit(player: RosterPlayer, marks: DraftChoice[]): RosterPlayer {
  const mark = marks.find((item) => item.playerId === player.id);
  const departure: Departure = mark?.drafted
    ? { kind: "draft", round: DRAFT_ROUND_NUMBERS.has(mark.round) ? mark.round : "1" }
    : { kind: "undrafted" };
  return { ...player, committedNext: false, departure };
}

function agePlayer(player: RosterPlayer): RosterPlayer[] {
  if (player.redshirt === "this-year") return [{ ...player, redshirt: "used" }];
  if (outOfEligibility(player)) return [];
  if (player.seasonsLeft == null) return [player];
  return [{ ...player, seasonsLeft: Math.max(0, player.seasonsLeft - 1) }];
}

export function focusSeason(state: DynastyState, index: number): DynastyState {
  const bookIndex = clamp(index, 0, Math.max(0, state.seasons.length - 1));
  return syncActive({ ...state, bookIndex });
}

export function patchSeason(state: DynastyState, id: string, recipe: (season: SeasonLog) => SeasonLog): DynastyState {
  return syncActive({
    ...state,
    seasons: state.seasons.map((season) => (season.id === id ? recipe(season) : season)),
  });
}

export function addAward(state: DynastyState, seasonId: string): DynastyState {
  return patchSeason(state, seasonId, (season) => ({
    ...season,
    awards: [...season.awards, { id: crypto.randomUUID(), honor: "", player: "" }],
  }));
}

export function addCoachMark(state: DynastyState): DynastyState {
  return { ...state, coachMarks: [...state.coachMarks, { id: crypto.randomUUID(), name: "", school: "", wins: 0, losses: 0 }] };
}

export const ROSTER_POSITIONS = ["QB", "RB", "WR", "TE", "LT", "LG", "C", "RG", "RT", "EDGE", "DT", "Sam", "Mike", "Will", "CB", "FS", "K", "P"] as const;

export const PLAYOFF_ROUNDS = ["First round", "Quarterfinal", "Semifinal", "Championship"] as const;

export const TROPHY_CATALOG: { kind: TrophyKind; title: string }[] = [
  { kind: "national", title: "National Championship" },
  { kind: "conference", title: "Conference Championship" },
  { kind: "division", title: "Division Championship" },
  { kind: "bowl", title: "Bowl Championship" },
  { kind: "heisman", title: "Heisman" },
  { kind: "award", title: "Walter Camp" },
  { kind: "award", title: "Maxwell" },
  { kind: "award", title: "Doak Walker" },
  { kind: "award", title: "Bednarik" },
  { kind: "award", title: "Nagurski" },
  { kind: "award", title: "Lombardi" },
  { kind: "award", title: "Thorpe" },
  { kind: "award", title: "Best DE" },
];

export function scoreResult(score: string): GameMark {
  const match = score.trim().match(/^(\d+)\s*[-–]\s*(\d+)$/);
  if (!match) return "";
  const us = Number(match[1]);
  const them = Number(match[2]);
  if (us === them) return "";
  return us > them ? "W" : "L";
}

export function applyScore(game: BookGame, score: string): BookGame {
  if (game.opponentId === "bye") return { ...game, score, result: "" };
  const parsed = scoreResult(score);
  return { ...game, score, result: parsed || (score.trim() === "" ? "" : game.result) };
}

export function setOpponent(game: BookGame, opponentId: string): BookGame {
  if (opponentId === "bye") return { ...game, opponentId: "bye", opponent: "Bye", result: "", score: "" };
  const team = teamById(opponentId);
  if (!team) return { ...game, opponentId: "", opponent: "" };
  return { ...game, opponentId: team.id, opponent: team.name };
}

export function markVsTeam(seasons: SeasonLog[], game: BookGame): Mark {
  return tally(seasons, (item) => sameTeam(item, game));
}

export function markVsCoach(seasons: SeasonLog[], coach: string): Mark {
  const key = coach.trim().toLowerCase();
  if (key === "") return { wins: 0, losses: 0 };
  return tally(seasons, (item) => item.opponentCoach.trim().toLowerCase() === key);
}

export type CoachLine = { name: string; school: string; wins: number; losses: number };

export function coachBoard(seasons: SeasonLog[]): CoachLine[] {
  const lines = new Map<string, CoachLine>();
  for (const season of seasons) {
    for (const game of season.games) {
      if (!counts(game)) continue;
      const name = game.opponentCoach.trim();
      if (name === "") continue;
      const key = name.toLowerCase();
      const line = lines.get(key) ?? { name, school: game.opponent.trim(), wins: 0, losses: 0 };
      if (game.result === "W") line.wins += 1;
      else line.losses += 1;
      if (game.opponent.trim()) line.school = game.opponent.trim();
      lines.set(key, line);
    }
  }
  return [...lines.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function winPct(mark: Mark): string {
  const games = mark.wins + mark.losses;
  if (games === 0) return "—";
  return `${Math.round((mark.wins / games) * 1000) / 10}%`;
}

export function blankPlayoffYear(year: number, id: string): PlayoffYear {
  return {
    id,
    year,
    games: PLAYOFF_ROUNDS.map((round, index) => ({
      id: `${id}-g${index + 1}`,
      round,
      seedA: "",
      teamA: "",
      scoreA: "",
      seedB: "",
      teamB: "",
      scoreB: "",
    })),
  };
}

export function earnedTrophies(seasons: SeasonLog[]): Trophy[] {
  const trophies: Trophy[] = [];
  for (const season of seasons) {
    const conference = season.games.find((game) => game.label === "Conference Championship");
    if (conference?.result === "W") {
      trophies.push({
        id: `auto-conference-${season.year}`,
        year: season.year,
        kind: "conference",
        title: "Conference Championship",
        player: "",
      });
    }
    const national = season.games.find((game) => game.label === "CFP National Championship");
    if (national?.result === "W") {
      trophies.push({
        id: `auto-national-${season.year}`,
        year: season.year,
        kind: "national",
        title: "National Championship",
        player: "",
      });
    }
  }
  return trophies;
}

export function displayTrophies(state: DynastyState): Trophy[] {
  const merged: Trophy[] = [];
  for (const trophy of [...state.trophies, ...earnedTrophies(state.seasons), ...awardTrophies(state.seasons)]) {
    const match = merged.find((item) => sameTrophy(item, trophy));
    if (!match) {
      merged.push({ ...trophy });
      continue;
    }
    if (!match.player && trophy.player) match.player = trophy.player;
  }
  return merged.sort((a, b) => b.year - a.year || a.title.localeCompare(b.title));
}

function awardTrophies(seasons: SeasonLog[]): Trophy[] {
  const trophies: Trophy[] = [];
  for (const season of seasons) {
    for (const award of season.awards) {
      const honor = award.honor.trim();
      if (honor === "") continue;
      const catalog = catalogTrophy(honor);
      trophies.push({
        id: `auto-award-${award.id}`,
        year: season.year,
        kind: catalog?.kind ?? "award",
        title: catalog?.title ?? honor,
        player: award.player.trim(),
      });
    }
  }
  return trophies;
}

function catalogTrophy(honor: string): { kind: TrophyKind; title: string } | null {
  const key = honor.toLowerCase();
  const exact = TROPHY_CATALOG.find((item) => item.title.toLowerCase() === key);
  if (exact) return exact;
  return TROPHY_CATALOG.find((item) => key.includes(item.title.toLowerCase())) ?? null;
}

function sameTrophy(left: Trophy, right: Trophy): boolean {
  if (left.year !== right.year || left.title.toLowerCase() !== right.title.toLowerCase()) return false;
  const a = left.player.trim().toLowerCase();
  const b = right.player.trim().toLowerCase();
  return a === "" || b === "" || a === b;
}

const PLAYOFF_LABELS: Record<string, string> = {
  "CFP Round One": "First round",
  "CFP Quarterfinal": "Quarterfinal",
  "CFP Semifinal": "Semifinal",
  "CFP National Championship": "Championship",
};

export type PlayoffViewGame = PlayoffGame & { fromSchedule: boolean };

export type PlayoffView = {
  id: string;
  year: number;
  manualId: string;
  games: PlayoffViewGame[];
};

/** Playoff tab rows. CFP games logged on a season are already filled in. */
export function schedulePlayoffs(state: DynastyState): PlayoffView[] {
  const derived = new Map<number, PlayoffViewGame[]>();
  for (const season of state.seasons) {
    const ours = teamById(season.teamId)?.name ?? "";
    const games = season.games.flatMap((game) => schedulePlayoffGame(season, game, ours));
    if (games.length === 0) continue;
    derived.set(season.year, [...(derived.get(season.year) ?? []), ...games]);
  }
  const years = new Set<number>([...derived.keys(), ...state.playoffs.map((item) => item.year)]);
  return [...years]
    .sort((a, b) => b - a)
    .map((year) => {
      const fromSchedule = derived.get(year) ?? [];
      const manual = state.playoffs.find((item) => item.year === year);
      const extras = (manual?.games ?? []).filter((game) => {
        if (!filledPlayoff(game)) return fromSchedule.length === 0;
        return !fromSchedule.some((row) => row.round === game.round && sameName(row.teamB, game.teamB));
      });
      const manualGames = fromSchedule.length === 0 ? (manual?.games ?? []) : extras.filter((game) => filledPlayoff(game));
      return {
        id: manual?.id ?? `auto-playoff-${year}`,
        year,
        manualId: manual?.id ?? "",
        games: [...fromSchedule, ...manualGames.map((game) => ({ ...game, fromSchedule: false }))],
      };
    });
}

function schedulePlayoffGame(season: SeasonLog, game: BookGame, ours: string): PlayoffViewGame[] {
  const round = PLAYOFF_LABELS[game.label];
  if (!round || isBye(game)) return [];
  if (game.opponent.trim() === "" && game.score.trim() === "") return [];
  const [scoreA, scoreB] = splitScore(game.score);
  return [
    {
      id: `auto-${season.id}-${game.id}`,
      round,
      seedA: "",
      teamA: ours,
      scoreA,
      seedB: "",
      teamB: game.opponent.trim(),
      scoreB,
      fromSchedule: true,
    },
  ];
}

function splitScore(score: string): [string, string] {
  const match = score.trim().match(/^(\d+)\s*[-–]\s*(\d+)$/);
  if (!match) return [score.trim(), ""];
  return [match[1], match[2]];
}

function filledPlayoff(game: PlayoffGame): boolean {
  return [game.seedA, game.teamA, game.scoreA, game.seedB, game.teamB, game.scoreB].some((value) => value.trim() !== "");
}

function sameName(left: string, right: string): boolean {
  const a = left.trim().toLowerCase();
  const b = right.trim().toLowerCase();
  return a !== "" && a === b;
}

export type RosterColumn = {
  key: string;
  year: number;
  title: string;
  live: boolean;
  players: RosterPlayer[];
};

/** Saved seasons, the roster in progress, and players committed for the next year. */
export function rosterColumns(state: DynastyState): RosterColumn[] {
  const latest = state.seasons[state.seasons.length - 1];
  const columns: RosterColumn[] = state.rosterHistory.map((snapshot) => ({
    key: `saved-${snapshot.year}`,
    year: snapshot.year,
    title: String(snapshot.year),
    live: false,
    players: snapshot.players,
  }));
  if (latest && !state.rosterHistory.some((item) => item.year === latest.year)) {
    columns.push({
      key: `live-${latest.year}`,
      year: latest.year,
      title: String(latest.year),
      live: true,
      players: state.roster.filter((player) => !player.committedNext),
    });
  }
  const incoming = state.roster.filter((player) => player.committedNext);
  if (latest && incoming.length > 0) {
    columns.push({
      key: "commits",
      year: latest.year + 1,
      title: `Committed for ${latest.year + 1}`,
      live: true,
      players: incoming,
    });
  }
  return columns;
}

export function addRecord(state: DynastyState, seasonId: string): DynastyState {
  return patchSeason(state, seasonId, (season) => ({
    ...season,
    records: [...season.records, { id: crypto.randomUUID(), label: "", player: "", value: "" }],
  }));
}

export function addPlayoffYear(state: DynastyState, year: number): DynastyState {
  if (state.playoffs.some((item) => item.year === year)) return state;
  return { ...state, playoffs: [...state.playoffs, blankPlayoffYear(year, crypto.randomUUID())] };
}

export function addPlayoffGame(state: DynastyState, year: number): DynastyState {
  const game: PlayoffGame = {
    id: crypto.randomUUID(),
    round: "First round",
    seedA: "",
    teamA: "",
    scoreA: "",
    seedB: "",
    teamB: "",
    scoreB: "",
  };
  const existing = state.playoffs.find((item) => item.year === year);
  if (!existing) return { ...state, playoffs: [...state.playoffs, { id: crypto.randomUUID(), year, games: [game] }] };
  return {
    ...state,
    playoffs: state.playoffs.map((item) => (item.id === existing.id ? { ...item, games: [...item.games, game] } : item)),
  };
}

export function addTrophy(state: DynastyState, trophy: Omit<Trophy, "id">): DynastyState {
  return { ...state, trophies: [...state.trophies, { ...trophy, id: crypto.randomUUID() }] };
}

function sameTeam(item: BookGame, game: BookGame): boolean {
  if (game.opponentId && game.opponentId !== "bye" && item.opponentId === game.opponentId) return true;
  const name = game.opponent.trim().toLowerCase();
  return name !== "" && item.opponent.trim().toLowerCase() === name;
}

function counts(game: BookGame): boolean {
  return !isBye(game) && (game.result === "W" || game.result === "L");
}

function tally(seasons: SeasonLog[], match: (game: BookGame) => boolean): Mark {
  const mark = { wins: 0, losses: 0 };
  for (const season of seasons) {
    for (const game of season.games) {
      if (!counts(game) || !match(game)) continue;
      if (game.result === "W") mark.wins += 1;
      else mark.losses += 1;
    }
  }
  return mark;
}

export function normalizeSeasons(input: unknown, school: string): SeasonLog[] {
  if (!Array.isArray(input) || input.length === 0) {
    const season = blankSeason();
    const teamId = teamIdForName(school);
    return [teamId ? { ...season, teamId } : season];
  }
  return input.slice(0, 40).map((item, index) => normalizeSeason(item, index));
}

export function normalizeRoster(input: unknown): RosterPlayer[] {
  if (!Array.isArray(input)) return [];
  return numberDepth(input.slice(0, 240).map((item, index) => normalizePlayer(item, `player-${index + 1}`)));
}

export function normalizeRosterHistory(input: unknown): RosterSnapshot[] {
  if (!Array.isArray(input)) return [];
  return input.slice(0, 40).map((item, index) => {
    const raw = (item ?? {}) as Partial<RosterSnapshot>;
    return {
      year: clamp(numberOr(raw.year, FIRST_YEAR + index), 2000, 2100),
      players: normalizeRoster(raw.players),
    };
  });
}

export function normalizePlayoffs(input: unknown): PlayoffYear[] {
  if (!Array.isArray(input)) return [];
  return input.slice(0, 40).map((item, index) => {
    const raw = (item ?? {}) as Partial<PlayoffYear>;
    const id = text(raw.id) || `playoff-${index + 1}`;
    const games = Array.isArray(raw.games) ? raw.games.slice(0, 24).map((game, gameIndex) => normalizePlayoffGame(game, `${id}-g${gameIndex + 1}`)) : [];
    return {
      id,
      year: clamp(numberOr(raw.year, FIRST_YEAR + index), 2000, 2100),
      games: games.length > 0 ? games : blankPlayoffYear(FIRST_YEAR, id).games,
    };
  });
}

export function normalizeTrophies(input: unknown): Trophy[] {
  if (!Array.isArray(input)) return [];
  const kinds = new Set<TrophyKind>(["national", "conference", "division", "bowl", "heisman", "award"]);
  return input.slice(0, 80).flatMap((item, index) => {
    const raw = (item ?? {}) as Partial<Trophy>;
    if (!kinds.has(raw.kind as TrophyKind)) return [];
    return [
      {
        id: text(raw.id) || `trophy-${index + 1}`,
        year: clamp(numberOr(raw.year, FIRST_YEAR), 2000, 2100),
        kind: raw.kind as TrophyKind,
        title: text(raw.title),
        player: text(raw.player),
      },
    ];
  });
}

export function normalizeCoachMarks(input: unknown): CoachMark[] {
  if (!Array.isArray(input)) return [];
  return input.slice(0, 80).map((item) => {
    const raw = (item ?? {}) as Partial<CoachMark>;
    return {
      id: text(raw.id) || crypto.randomUUID(),
      name: text(raw.name),
      school: text(raw.school),
      wins: count(raw.wins),
      losses: count(raw.losses),
    };
  });
}

function normalizeSeason(input: unknown, index: number): SeasonLog {
  const base = blankSeason(FIRST_YEAR + index, `season-${index + 1}`);
  const raw = (input ?? {}) as Partial<SeasonLog>;
  const id = text(raw.id) || base.id;
  return {
    ...base,
    id,
    year: clamp(numberOr(raw.year, base.year), 2000, 2100),
    teamId: teamById(text(raw.teamId)) ? text(raw.teamId) : "",
    role: raw.role === "OC" || raw.role === "DC" ? raw.role : "HC",
    games: normalizeGames(raw.games, id),
    stats: { ...base.stats, ...pickStats(raw.stats) },
    leaders: normalizeLeaders(raw.leaders, id),
    records: normalizeRecords(raw.records, id),
    awards: normalizeAwards(raw.awards),
    hc: text(raw.hc),
    oc: text(raw.oc),
    dc: text(raw.dc),
    hcNext: text(raw.hcNext),
    ocNext: text(raw.ocNext),
    dcNext: text(raw.dcNext),
    offense: normalizeDepth(raw.offense, base.offense, id, "o"),
    defense: normalizeDepth(raw.defense, base.defense, id, "d"),
  };
}

function scheduleKey(id: string, label: string): string {
  const fromId = id.match(/-(w\d+|ccg|cfp[1-4])$/)?.[1];
  if (fromId) return fromId;
  const week = label.match(/^Week (\d+)$/i);
  if (week) return `w${Number(week[1])}`;
  if (label === "Conference Championship") return "ccg";
  if (label === "CFP Round One") return "cfp1";
  if (label === "CFP Quarterfinal") return "cfp2";
  if (label === "CFP Semifinal") return "cfp3";
  if (label === "CFP National Championship") return "cfp4";
  return "";
}

function readSavedGame(raw: Partial<BookGame>, game: BookGame): BookGame {
  const score = text(raw.score);
  const parsed = scoreResult(score);
  const opponentId = text(raw.opponentId);
  const known = opponentId === "bye" || teamById(opponentId) ? opponentId : "";
  return {
    ...game,
    site: raw.site === "vs" || raw.site === "at" ? raw.site : "",
    date: text(raw.date),
    opponentId: known,
    opponent: known === "bye" ? "Bye" : text(raw.opponent),
    opponentCoach: text(raw.opponentCoach),
    score: known === "bye" ? "" : score,
    result: known === "bye" ? "" : parsed || (raw.result === "W" || raw.result === "L" ? raw.result : ""),
    conference: raw.conference === true,
  };
}

function normalizeGames(input: unknown, seasonId: string): BookGame[] {
  const base = blankSeason(FIRST_YEAR, seasonId).games;
  if (!Array.isArray(input)) return base;
  const saved = new Map<string, Partial<BookGame>>();
  for (const item of input) {
    const raw = (item ?? {}) as Partial<BookGame>;
    const key = scheduleKey(text(raw.id), text(raw.label));
    if (key === "" || key === "w15") continue;
    saved.set(key, raw);
  }
  return base.map((game) => {
    const raw = saved.get(scheduleKey(game.id, game.label));
    return raw ? readSavedGame(raw, game) : game;
  });
}

function normalizeLeaders(input: unknown, seasonId: string): SeasonLeader[] {
  const base = blankSeason(FIRST_YEAR, seasonId).leaders;
  if (!Array.isArray(input)) return base;
  return base.map((leader, index) => {
    const raw = (input[index] ?? {}) as Partial<SeasonLeader>;
    return {
      ...leader,
      category: text(raw.category) || leader.category,
      player: text(raw.player),
      value: text(raw.value),
      scope: text(raw.scope),
    };
  });
}

function normalizeAwards(input: unknown): SeasonAward[] {
  if (!Array.isArray(input)) return [];
  return input.slice(0, 40).flatMap((item, index) => {
    const raw = (item ?? {}) as Partial<SeasonAward>;
    const honor = text(raw.honor);
    const player = text(raw.player);
    if (player === "" && (honor === "" || HONORS.includes(honor))) return [];
    return [{ id: text(raw.id) || `award-${index + 1}`, honor, player }];
  });
}

function normalizePlayer(input: unknown, fallbackId: string): RosterPlayer {
  const raw = (input ?? {}) as Partial<RosterPlayer>;
  const left = raw.seasonsLeft;
  return {
    id: text(raw.id) || fallbackId,
    position: chartPosition(text(raw.position)),
    name: text(raw.name),
    nil: text(raw.nil),
    overall: text(raw.overall),
    seasonsLeft: typeof left === "number" && Number.isInteger(left) ? clamp(left, 0, 8) : null,
    redshirt: raw.redshirt === "used" || raw.redshirt === "this-year" ? raw.redshirt : "none",
    depth: typeof raw.depth === "number" && raw.depth >= 1 ? clamp(Math.round(raw.depth), 1, 12) : 0,
    committedNext: raw.committedNext === true,
    portal: raw.portal === true,
    fromSchool: text(raw.fromSchool),
    classYear: typeof raw.classYear === "number" && Number.isInteger(raw.classYear) ? clamp(raw.classYear, 2000, 2100) : null,
    departure: normalizeDeparture(raw.departure),
  };
}

function normalizeDeparture(input: unknown): Departure | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as { kind?: unknown; school?: unknown; round?: unknown };
  if (raw.kind === "school") {
    const school = text(raw.school);
    return school ? { kind: "school", school } : null;
  }
  if (raw.kind === "draft") {
    const round = text(raw.round);
    return round ? { kind: "draft", round } : null;
  }
  if (raw.kind === "undrafted") return { kind: "undrafted" };
  return null;
}

function normalizePlayoffGame(input: unknown, fallbackId: string): PlayoffGame {
  const raw = (input ?? {}) as Partial<PlayoffGame>;
  return {
    id: text(raw.id) || fallbackId,
    round: text(raw.round),
    seedA: text(raw.seedA),
    teamA: text(raw.teamA),
    scoreA: text(raw.scoreA),
    seedB: text(raw.seedB),
    teamB: text(raw.teamB),
    scoreB: text(raw.scoreB),
  };
}

function normalizeRecords(input: unknown, seasonId: string): SeasonRecord[] {
  if (!Array.isArray(input) || input.length === 0) {
    return [{ id: `${seasonId}-record-1`, label: "", player: "", value: "" }];
  }
  return input.slice(0, 40).map((item, index) => {
    const raw = (item ?? {}) as Partial<SeasonRecord>;
    return {
      id: text(raw.id) || `${seasonId}-record-${index + 1}`,
      label: text(raw.label),
      player: text(raw.player),
      value: text(raw.value),
    };
  });
}

function namedPosition(raw: string): string {
  return raw.trim() === "" ? "" : chartPosition(raw);
}

function normalizeDepth(input: unknown, base: DepthSlot[], seasonId: string, side: "o" | "d"): DepthSlot[] {
  if (!Array.isArray(input)) {
    return base.map((slot) => ({ ...slot, id: slot.id.replace(/^season-\d+/, seasonId) }));
  }
  return base.map((slot, index) => {
    const raw = (input[index] ?? {}) as Partial<DepthSlot>;
    return {
      id: `${seasonId}-${side}-${index}`,
      position: namedPosition(text(raw.position) || slot.position),
      number: text(raw.number).replace(/[^\d]/g, "").slice(0, 3),
      name: text(raw.name),
    };
  });
}

function pickStats(input: unknown): Partial<SeasonStats> {
  const raw = (input ?? {}) as Partial<SeasonStats>;
  const stats: Partial<SeasonStats> = {};
  for (const key of [
    "rank",
    "yards",
    "passing",
    "rushing",
    "ppg",
    "passTd",
    "rushTd",
    "sacks",
    "fumbles",
    "interceptions",
    "pointsAllowed",
  ] as const) {
    stats[key] = text(raw[key]);
  }
  return stats;
}

function staffCell(season: SeasonLog, role: "HC" | "OC" | "DC"): { name: string; post: string } {
  const team = teamById(season.teamId);
  const school = team?.name ?? "";
  if (role === "HC") return { name: season.hc, post: joinPost(school, "HC", season.hcNext) };
  if (role === "OC") return { name: season.oc, post: joinPost(school, "OC", season.ocNext) };
  return { name: season.dc, post: joinPost(school, "DC", season.dcNext) };
}

function joinPost(school: string, role: string, next: string): string {
  const here = school ? `${school} ${role}` : "";
  if (here && next) return `${here} · ${next}`;
  return here || next;
}

function syncActive(state: DynastyState): DynastyState {
  const season = state.seasons[state.bookIndex];
  if (!season) return state;
  const team = teamById(season.teamId);
  return {
    ...state,
    role: season.role,
    school: team ? team.name : state.school,
    conference: team ? team.conference : state.conference,
  };
}

function isBye(game: BookGame): boolean {
  return game.opponentId === "bye" || game.opponent.trim().toLowerCase().startsWith("bye");
}

const MIN_CONTRAST = 4.5;

export function contrastRatio(left: string, right: string): number {
  const lighter = Math.max(luminance(left), luminance(right));
  const darker = Math.min(luminance(left), luminance(right));
  return (lighter + 0.05) / (darker + 0.05);
}

function readableOn(background: string, preferred: string): string {
  const bg = paint(background) ?? "#1f6b45";
  const raw = paint(preferred) ?? "#14201a";
  if (contrastRatio(raw, bg) >= MIN_CONTRAST) return raw;
  let winner = "";
  let winnerStep = 11;
  for (const toward of ["#000000", "#ffffff"]) {
    for (let step = 1; step <= 10; step += 1) {
      const next = step === 10 ? toward : mix(raw, toward, step / 10);
      if (contrastRatio(next, bg) >= MIN_CONTRAST) {
        if (step < winnerStep) {
          winner = next;
          winnerStep = step;
        }
        break;
      }
    }
  }
  if (winner) return winner;
  return contrastRatio("#ffffff", bg) >= contrastRatio("#000000", bg) ? "#ffffff" : "#000000";
}

function readableBrand(hex: string, other: string): string {
  const first = paint(hex);
  if (first && !nearWhite(first)) return first;
  const second = paint(other);
  if (second && !nearWhite(second)) return second;
  return "#1f6b45";
}

function paint(hex: string): string | null {
  const raw = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(raw)) return null;
  return `#${raw.toLowerCase()}`;
}

function nearWhite(hex: string): boolean {
  const { r, g, b } = rgb(hex);
  return r > 236 && g > 236 && b > 236;
}

function luminance(hex: string): number {
  const { r, g, b } = rgb(hex);
  const lin = (channel: number) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function mix(from: string, toward: string, amount: number): string {
  const a = rgb(from);
  const b = rgb(toward);
  const channel = (left: number, right: number) => Math.round(left + (right - left) * amount);
  return toHex(channel(a.r, b.r), channel(a.g, b.g), channel(a.b, b.b));
}

function rgb(hex: string): { r: number; g: number; b: number } {
  const raw = hex.replace("#", "");
  return { r: parseInt(raw.slice(0, 2), 16), g: parseInt(raw.slice(2, 4), 16), b: parseInt(raw.slice(4, 6), 16) };
}

function toHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

function count(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value)) return 0;
  return clamp(value, 0, 99);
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
