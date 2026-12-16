/** Blank season book in the shape of the old dynasty sheet. No prior results live here. */

import type { CoachRole, DynastyState } from "./dynasty";
import { CONFERENCES, teamById, TEAMS, type CollegeTeam } from "./teams";

export type GameSiteMark = "" | "vs" | "at";
export type GameMark = "" | "W" | "L";

export type BookGame = {
  id: string;
  label: string;
  site: GameSiteMark;
  date: string;
  opponent: string;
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
  ...Array.from({ length: 15 }, (_, index) => ({ id: `w${index + 1}`, label: `Week ${index + 1}` })),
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
  ["lolb", "LOLB"],
  ["mlb", "MLB"],
  ["rolb", "ROLB"],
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
      opponent: "",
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
    awards: HONORS.map((honor, index) => ({
      id: `${id}-award-${index}`,
      honor,
      player: "",
    })),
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
      const team = matchTeam(opponent);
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
    "--team-accent": palette.accent,
  };
}

export function teamPalette(team: CollegeTeam | null): { primary: string; deep: string; ink: string; accent: string } {
  if (!team) {
    return { primary: "#1f6b45", deep: "#0f3d28", ink: "#f4fff7", accent: "#c4a574" };
  }
  const primary = readableBrand(team.primary, team.secondary);
  const accent = readableBrand(team.secondary, team.primary);
  return {
    primary,
    deep: mix(primary, "#0c1410", 0.45),
    ink: luminance(primary) > 0.42 ? "#14201a" : "#f7f3ea",
    accent: accent === primary ? mix(primary, "#ffffff", 0.35) : accent,
  };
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

export function addBookSeason(state: DynastyState): DynastyState {
  const last = state.seasons[state.seasons.length - 1];
  const year = last ? Math.min(2100, last.year + 1) : FIRST_YEAR;
  const season = blankSeason(year, crypto.randomUUID());
  return focusSeason({ ...state, seasons: [...state.seasons, season] }, state.seasons.length);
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

export function normalizeSeasons(input: unknown, school: string): SeasonLog[] {
  if (!Array.isArray(input) || input.length === 0) {
    const season = blankSeason();
    const teamId = teamIdForName(school);
    return [teamId ? { ...season, teamId } : season];
  }
  return input.slice(0, 40).map((item, index) => normalizeSeason(item, index));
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
    awards: normalizeAwards(raw.awards, id),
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

function normalizeGames(input: unknown, seasonId: string): BookGame[] {
  const base = blankSeason(FIRST_YEAR, seasonId).games;
  if (!Array.isArray(input)) return base;
  return base.map((game, index) => {
    const raw = (input[index] ?? {}) as Partial<BookGame>;
    return {
      ...game,
      site: raw.site === "vs" || raw.site === "at" ? raw.site : "",
      date: text(raw.date),
      opponent: text(raw.opponent),
      score: text(raw.score),
      result: raw.result === "W" || raw.result === "L" ? raw.result : "",
      conference: raw.conference === true,
    };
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

function normalizeAwards(input: unknown, seasonId: string): SeasonAward[] {
  const base = blankSeason(FIRST_YEAR, seasonId).awards;
  if (!Array.isArray(input)) return base;
  const rows = input.slice(0, 40).map((item, index) => {
    const raw = (item ?? {}) as Partial<SeasonAward>;
    return {
      id: text(raw.id) || `${seasonId}-award-${index}`,
      honor: text(raw.honor) || base[index]?.honor || "",
      player: text(raw.player),
    };
  });
  return rows.length > 0 ? rows : base;
}

function normalizeDepth(input: unknown, base: DepthSlot[], seasonId: string, side: "o" | "d"): DepthSlot[] {
  if (!Array.isArray(input)) {
    return base.map((slot) => ({ ...slot, id: slot.id.replace(/^season-\d+/, seasonId) }));
  }
  return base.map((slot, index) => {
    const raw = (input[index] ?? {}) as Partial<DepthSlot>;
    return {
      id: `${seasonId}-${side}-${index}`,
      position: text(raw.position) || slot.position,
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
  return game.opponent.trim().toLowerCase().startsWith("bye");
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
