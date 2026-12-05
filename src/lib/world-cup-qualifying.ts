import { nationById, type Nation } from "./world-cup-nations";
import type { FederationId } from "./world-cup";

export type QualFederationId = Extract<FederationId, "afc" | "caf" | "concacaf">;

export type GroupSize = 3 | 4 | 6;

export type GroupFixture = {
  id: string;
  homeSlot: number;
  awaySlot: number;
};

export type QualGroup = {
  id: string;
  round: string;
  letter: string;
  size: GroupSize;
  /** How many teams from this table go through (highlighted). */
  advance: number;
  /** Places after `advance` that feed the federation play-off ranking. */
  playoffPlaces?: number;
  fixtures: GroupFixture[];
};

export type KnockoutTie = {
  id: string;
  homeSeed: number;
  awaySeed: number;
  homeId: string | null;
  awayId: string | null;
};

export type QualRound =
  | { id: string; name: string; kind: "knockout"; blurb: string; ties: KnockoutTie[] }
  | { id: string; name: string; kind: "groups"; blurb: string; groups: QualGroup[] }
  | { id: string; name: string; kind: "playoff"; blurb: string; idPrefix: string };

export type FederationQualifying = {
  id: QualFederationId;
  rounds: QualRound[];
};

export type Score = { home: number | null; away: number | null };

export type QualifyingState = {
  /** Overview slot id -> nation id once Reed places a qualified team. */
  overviewSlots: Record<string, string>;
  /** groupId -> nation id per 1-based slot (index 0 unused conceptually; stored 0-based). */
  groupTeams: Record<string, (string | null)[]>;
  /** fixture or `{tieId}-g1` / `{tieId}-g2` / `playoffId-g1` scores. */
  scores: Record<string, Score>;
  /** knockout ties whose sides the user picked. */
  tieTeams: Record<string, { home: string | null; away: string | null }>;
};

export const EMPTY_QUALIFYING_STATE: QualifyingState = {
  overviewSlots: {},
  groupTeams: {},
  scores: {},
  tieTeams: {},
};

const FOUR_TEAM_PAIRS: Array<[number, number]> = [
  [1, 2],
  [3, 4],
  [4, 2],
  [1, 3],
  [2, 3],
  [4, 1],
  [2, 1],
  [4, 3],
  [2, 4],
  [3, 1],
  [3, 2],
  [1, 4],
];

const SIX_TEAM_PAIRS: Array<[number, number]> = [
  [1, 2],
  [3, 6],
  [4, 5],
  [1, 6],
  [2, 5],
  [3, 4],
  [1, 5],
  [2, 3],
  [4, 6],
  [1, 4],
  [2, 6],
  [3, 5],
  [1, 3],
  [2, 4],
  [5, 6],
  [2, 1],
  [6, 3],
  [5, 4],
  [6, 1],
  [5, 2],
  [4, 3],
  [5, 1],
  [6, 4],
  [3, 2],
  [4, 1],
  [5, 3],
  [6, 2],
  [3, 1],
  [4, 2],
  [6, 5],
];

const THREE_TEAM_PAIRS: Array<[number, number]> = [
  [1, 2],
  [3, 1],
  [2, 3],
  [2, 1],
  [1, 3],
  [3, 2],
];

function fixturesFor(groupId: string, size: GroupSize): GroupFixture[] {
  const pairs = size === 6 ? SIX_TEAM_PAIRS : size === 3 ? THREE_TEAM_PAIRS : FOUR_TEAM_PAIRS;
  return pairs.map(([homeSlot, awaySlot], index) => ({
    id: `${groupId}-m${index + 1}`,
    homeSlot,
    awaySlot,
  }));
}

function groupsOf(
  prefix: string,
  round: string,
  letters: string,
  size: GroupSize,
  advance = size === 3 ? 1 : 2,
  playoffPlaces = 0,
): QualGroup[] {
  return letters.split("").map((letter) => {
    const id = `${prefix}-${letter.toLowerCase()}`;
    return {
      id,
      round,
      letter,
      size,
      advance,
      playoffPlaces: playoffPlaces || undefined,
      fixtures: fixturesFor(id, size),
    };
  });
}

/** AFC round 1: 10 two-legged ties, seeds 14–35 as in the Numbers file (24/25 omitted). */
const AFC_R1_SEEDS: Array<[number, number]> = [
  [14, 35],
  [15, 34],
  [16, 33],
  [17, 32],
  [18, 31],
  [19, 30],
  [20, 29],
  [21, 28],
  [22, 27],
  [23, 26],
];

/** CONCACAF round 1 seeds from the Numbers file (ranked 14–35). Sides start blank. */
const CONCACAF_R1_SEEDS: Array<[number, number]> = [
  [14, 35],
  [15, 34],
  [16, 33],
  [17, 32],
  [18, 31],
  [19, 30],
  [20, 29],
  [21, 28],
  [22, 27],
  [23, 26],
  [24, 25],
];

function knockoutTies(prefix: string, rows: Array<[number, number]>): KnockoutTie[] {
  return rows.map(([homeSeed, awaySeed], index) => ({
    id: `${prefix}-${index + 1}`,
    homeSeed,
    awaySeed,
    homeId: null,
    awayId: null,
  }));
}

export const AFC_QUALIFYING: FederationQualifying = {
  id: "afc",
  rounds: [
    {
      id: "afc-r1",
      name: "Round 1",
      kind: "knockout",
      blurb: "20 lowest-ranked sides, 10 two-legged ties. Winners join Round 2.",
      ties: knockoutTies("afc-r1", AFC_R1_SEEDS),
    },
    {
      id: "afc-r2",
      name: "Round 2",
      kind: "groups",
      blurb: "Nine groups of four. Top two in each go to Round 3 (18 teams).",
      groups: groupsOf("afc-r2", "Round 2", "ABCDEFGHI", 4),
    },
    {
      id: "afc-r3",
      name: "Round 3",
      kind: "groups",
      blurb: "Three groups of six. Top two qualify. Third and fourth go to Round 4.",
      groups: groupsOf("afc-r3", "Round 3", "ABC", 6),
    },
    {
      id: "afc-r4",
      name: "Round 4",
      kind: "groups",
      blurb: "Two groups of three. Winners qualify. Runners-up meet in Round 5.",
      groups: groupsOf("afc-r4", "Round 4", "AB", 3),
    },
    {
      id: "afc-r5",
      name: "Round 5",
      kind: "playoff",
      blurb: "Two-legged play-off between the Round 4 runners-up. Winner to the intercontinental play-off.",
      idPrefix: "afc-r5",
    },
  ],
};

export const CAF_QUALIFYING: FederationQualifying = {
  id: "caf",
  rounds: [
    {
      id: "caf-r1",
      name: "Round 1",
      kind: "groups",
      blurb: "Nine groups of six. Winners qualify. The four best runners-up go to the play-off.",
      groups: groupsOf("caf-r1", "Round 1", "ABCDEFGHI", 6, 1, 1),
    },
    {
      id: "caf-po",
      name: "Play-off",
      kind: "playoff",
      blurb: "Best four runners-up, two-legged semis then a final. Winner to the intercontinental play-off.",
      idPrefix: "caf-po",
    },
  ],
};

export const CONCACAF_QUALIFYING: FederationQualifying = {
  id: "concacaf",
  rounds: [
    {
      id: "concacaf-r1",
      name: "Round 1",
      kind: "knockout",
      blurb: "Teams ranked 14–35, highest vs lowest, two legs. Eleven winners join Round 2.",
      ties: knockoutTies("concacaf-r1", CONCACAF_R1_SEEDS),
    },
    {
      id: "concacaf-r2",
      name: "Round 2",
      kind: "groups",
      blurb: "Six groups of four. Top two in each go to Round 3 (12 teams).",
      groups: groupsOf("concacaf-r2", "Round 2", "ABCDEF", 4),
    },
    {
      id: "concacaf-r3",
      name: "Round 3",
      kind: "groups",
      blurb: "Three groups of four. Top two qualify. The two best thirds meet for the play-off path.",
      groups: groupsOf("concacaf-r3", "Round 3", "ABC", 4),
    },
    {
      id: "concacaf-po",
      name: "Play-off",
      kind: "playoff",
      blurb: "Two-legged tie between the two best Round 3 third-place teams. Winner to the intercontinental play-off.",
      idPrefix: "concacaf-po",
    },
  ],
};

export function qualifyingFor(id: QualFederationId): FederationQualifying {
  if (id === "afc") return AFC_QUALIFYING;
  if (id === "caf") return CAF_QUALIFYING;
  return CONCACAF_QUALIFYING;
}

export function isQualFederationId(value: string): value is QualFederationId {
  return value === "afc" || value === "caf" || value === "concacaf";
}

export function playoffPrefix(federation: QualFederationId): string {
  if (federation === "afc") return "afc-r5";
  if (federation === "caf") return "caf-po-final";
  return "concacaf-po";
}

export type StandingRow = {
  slot: number;
  nationId: string | null;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
};

function emptyRow(slot: number, nationId: string | null): StandingRow {
  return {
    slot,
    nationId,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    gd: 0,
    points: 0,
  };
}

export function parseScore(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === "") return null;
  if (!/^\d{1,2}$/.test(trimmed)) return null;
  return Number(trimmed);
}

export function scoreOf(state: QualifyingState, id: string): Score {
  return state.scores[id] ?? { home: null, away: null };
}

export function groupTeamIds(state: QualifyingState, group: QualGroup): (string | null)[] {
  const stored = state.groupTeams[group.id];
  const next = Array.from({ length: group.size }, (_, index) => stored?.[index] ?? null);
  return next;
}

function applyResult(row: StandingRow, gf: number, ga: number) {
  row.played += 1;
  row.gf += gf;
  row.ga += ga;
  row.gd = row.gf - row.ga;
  if (gf > ga) {
    row.won += 1;
    row.points += 3;
  } else if (gf === ga) {
    row.drawn += 1;
    row.points += 1;
  } else {
    row.lost += 1;
  }
}

export function compareStandings(a: StandingRow, b: StandingRow): number {
  if (b.points !== a.points) return b.points - a.points;
  if (b.gd !== a.gd) return b.gd - a.gd;
  if (b.gf !== a.gf) return b.gf - a.gf;
  return a.slot - b.slot;
}

export function groupStandings(group: QualGroup, state: QualifyingState): StandingRow[] {
  const teams = groupTeamIds(state, group);
  const rows = teams.map((nationId, index) => emptyRow(index + 1, nationId));
  for (const fixture of group.fixtures) {
    const score = scoreOf(state, fixture.id);
    if (score.home === null || score.away === null) continue;
    const home = rows[fixture.homeSlot - 1];
    const away = rows[fixture.awaySlot - 1];
    if (!home || !away) continue;
    applyResult(home, score.home, score.away);
    applyResult(away, score.away, score.home);
  }
  return [...rows].sort(compareStandings);
}

export type TieState = {
  homeId: string | null;
  awayId: string | null;
  game1: Score;
  game2: Score;
  aggHome: number | null;
  aggAway: number | null;
  winnerId: string | null;
};

export function knockoutSides(tie: KnockoutTie, state: QualifyingState): {
  homeId: string | null;
  awayId: string | null;
} {
  const override = state.tieTeams[tie.id];
  return {
    homeId: override?.home !== undefined ? override.home : tie.homeId,
    awayId: override?.away !== undefined ? override.away : tie.awayId,
  };
}

export function twoLeggedResult(
  idPrefix: string,
  homeId: string | null,
  awayId: string | null,
  state: QualifyingState,
): TieState {
  const game1 = scoreOf(state, `${idPrefix}-g1`);
  const game2 = scoreOf(state, `${idPrefix}-g2`);
  const complete =
    game1.home !== null && game1.away !== null && game2.home !== null && game2.away !== null;
  const aggHome = complete ? (game1.home as number) + (game2.away as number) : null;
  const aggAway = complete ? (game1.away as number) + (game2.home as number) : null;
  let winnerId: string | null = null;
  if (complete && aggHome !== null && aggAway !== null && aggHome !== aggAway) {
    winnerId = aggHome > aggAway ? homeId : awayId;
  }
  return { homeId, awayId, game1, game2, aggHome, aggAway, winnerId };
}

export function knockoutResult(tie: KnockoutTie, state: QualifyingState): TieState {
  const sides = knockoutSides(tie, state);
  return twoLeggedResult(tie.id, sides.homeId, sides.awayId, state);
}

function groupsIn(qual: FederationQualifying, roundId: string): QualGroup[] {
  const round = qual.rounds.find((item) => item.id === roundId);
  return round?.kind === "groups" ? round.groups : [];
}

function rankedNation(row: StandingRow | undefined): string | null {
  return row?.nationId ?? null;
}

function placeRows(groups: QualGroup[], state: QualifyingState, placeIndex: number): StandingRow[] {
  const rows = groups
    .map((group) => groupStandings(group, state)[placeIndex])
    .filter((row): row is StandingRow => Boolean(row?.nationId));
  rows.sort(compareStandings);
  return rows;
}

function bestThirds(groups: QualGroup[], state: QualifyingState, count: number): string[] {
  return placeRows(groups, state, 2)
    .slice(0, count)
    .map((row) => row.nationId as string);
}

export function rankedRunnersUp(state: QualifyingState): StandingRow[] {
  return placeRows(groupsIn(CAF_QUALIFYING, "caf-r1"), state, 1);
}

export type CafPlayoffBracket = {
  runnersUp: StandingRow[];
  sf1: TieState;
  sf2: TieState;
  final: TieState;
};

export function cafPlayoffBracket(state: QualifyingState): CafPlayoffBracket {
  const runnersUp = rankedRunnersUp(state);
  const seeds = runnersUp.slice(0, 4).map((row) => row.nationId as string);
  const sf1 = twoLeggedResult("caf-po-sf1", seeds[0] ?? null, seeds[3] ?? null, state);
  const sf2 = twoLeggedResult("caf-po-sf2", seeds[1] ?? null, seeds[2] ?? null, state);
  const final = twoLeggedResult("caf-po-final", sf1.winnerId, sf2.winnerId, state);
  return { runnersUp, sf1, sf2, final };
}

export function playoffSides(
  federation: QualFederationId,
  state: QualifyingState,
): { homeId: string | null; awayId: string | null } {
  if (federation === "afc") {
    const groups = groupsIn(AFC_QUALIFYING, "afc-r4");
    return {
      homeId: rankedNation(groupStandings(groups[0]!, state)[1]),
      awayId: rankedNation(groupStandings(groups[1]!, state)[1]),
    };
  }
  if (federation === "caf") {
    const { final } = cafPlayoffBracket(state);
    return { homeId: final.homeId, awayId: final.awayId };
  }
  const thirds = bestThirds(groupsIn(CONCACAF_QUALIFYING, "concacaf-r3"), state, 2);
  return { homeId: thirds[0] ?? null, awayId: thirds[1] ?? null };
}

export function playoffResult(federation: QualFederationId, state: QualifyingState): TieState {
  if (federation === "caf") return cafPlayoffBracket(state).final;
  const sides = playoffSides(federation, state);
  return twoLeggedResult(playoffPrefix(federation), sides.homeId, sides.awayId, state);
}

export type OverviewFill = {
  direct: (string | null)[];
  playoff: string | null;
};

export function overviewFill(
  federation: QualFederationId,
  state: QualifyingState,
): OverviewFill {
  if (federation === "afc") {
    const r3 = groupsIn(AFC_QUALIFYING, "afc-r3");
    const r4 = groupsIn(AFC_QUALIFYING, "afc-r4");
    const direct: (string | null)[] = [];
    for (const group of r3) {
      const table = groupStandings(group, state);
      direct.push(rankedNation(table[0]), rankedNation(table[1]));
    }
    for (const group of r4) {
      direct.push(rankedNation(groupStandings(group, state)[0]));
    }
    return { direct, playoff: playoffResult("afc", state).winnerId };
  }
  if (federation === "caf") {
    const groups = groupsIn(CAF_QUALIFYING, "caf-r1");
    const direct = groups.map((group) => rankedNation(groupStandings(group, state)[0]));
    return { direct, playoff: playoffResult("caf", state).winnerId };
  }
  const r3 = groupsIn(CONCACAF_QUALIFYING, "concacaf-r3");
  const direct: (string | null)[] = [];
  for (const group of r3) {
    const table = groupStandings(group, state);
    direct.push(rankedNation(table[0]), rankedNation(table[1]));
  }
  return { direct, playoff: playoffResult("concacaf", state).winnerId };
}

export function nationForSlot(nationId: string | null): Nation | null {
  return nationById(nationId);
}

export function overviewNationId(state: QualifyingState, slotId: string): string | null {
  return state.overviewSlots[slotId] ?? null;
}
