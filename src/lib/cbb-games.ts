import type {
  CbbGameLocation,
  CbbPlayedGame,
  CbbQuad,
  CbbTeam,
  CbbTeamMetrics,
  QuadRecord,
} from "./cbb-types";

export function lastPlayedGame(teamId: string, games: CbbPlayedGame[]): CbbPlayedGame | null {
  let best: CbbPlayedGame | null = null;
  let bestKey = "";
  let bestIndex = -1;
  games.forEach((game, index) => {
    if (game.status !== "final" || !game.winnerId) return;
    if (game.homeTeamId !== teamId && game.awayTeamId !== teamId) return;
    const key = game.date ?? "";
    if (!best || key > bestKey || (key === bestKey && index > bestIndex)) {
      best = game;
      bestKey = key;
      bestIndex = index;
    }
  });
  return best;
}

export function formatLastResult(
  teamId: string,
  game: CbbPlayedGame,
  teamsById: Map<string, CbbTeam>,
): string {
  const opponentId = game.homeTeamId === teamId ? game.awayTeamId : game.homeTeamId;
  const opponent = teamsById.get(opponentId)?.shortName ?? "Opp";
  const result = game.winnerId === teamId ? "W" : "L";
  const loc = game.homeTeamId === teamId ? "vs" : "@";
  return `${result} ${loc} ${opponent}`;
}

export type CbbTeamGameView = {
  gameId: string;
  date: string | null;
  opponentId: string;
  opponentName: string;
  opponentNet: number | null;
  location: CbbGameLocation;
  status: CbbPlayedGame["status"];
  result: "W" | "L" | null;
  teamScore: number | null;
  opponentScore: number | null;
  quad: CbbQuad | null;
};

const QUAD_CUTOFFS: Record<CbbGameLocation, readonly [number, number, number]> = {
  home: [30, 75, 135],
  neutral: [50, 100, 200],
  away: [75, 135, 240],
};

export function opponentIdFor(teamId: string, game: CbbPlayedGame): string | null {
  if (game.homeTeamId === teamId) return game.awayTeamId;
  if (game.awayTeamId === teamId) return game.homeTeamId;
  return null;
}

export function gameLocation(teamId: string, game: CbbPlayedGame): CbbGameLocation {
  if (game.neutralSite) return "neutral";
  return game.homeTeamId === teamId ? "home" : "away";
}

export function locLabel(location: CbbGameLocation): string {
  if (location === "home") return "vs";
  if (location === "away") return "@";
  return "n";
}

/** NCAA NET quadrant from site and opponent NET. Missing / non-D1 NET counts as Q4. */
export function quadForNet(location: CbbGameLocation, net: number | null | undefined): CbbQuad {
  if (net == null || !Number.isFinite(net) || net < 1) return 4;
  const [q1, q2, q3] = QUAD_CUTOFFS[location];
  if (net <= q1) return 1;
  if (net <= q2) return 2;
  if (net <= q3) return 3;
  return 4;
}

function opponentNameFor(
  opponentId: string,
  game: CbbPlayedGame,
  teamsById: Map<string, CbbTeam>,
): string {
  const listed = teamsById.get(opponentId)?.shortName;
  if (listed) return listed;
  if (game.homeTeamId === opponentId && game.homeName) return game.homeName;
  if (game.awayTeamId === opponentId && game.awayName) return game.awayName;
  return "Opp";
}

export function gamesForCbbTeam(
  teamId: string,
  games: CbbPlayedGame[],
  teamsById: Map<string, CbbTeam>,
  metrics: Map<string, CbbTeamMetrics>,
): CbbTeamGameView[] {
  const rows: CbbTeamGameView[] = [];
  for (const game of games) {
    const opponentId = opponentIdFor(teamId, game);
    if (!opponentId) continue;
    const location = gameLocation(teamId, game);
    const isHome = game.homeTeamId === teamId;
    const result =
      game.status === "final" && game.winnerId
        ? game.winnerId === teamId
          ? "W"
          : "L"
        : null;
    const opponentNet = metrics.get(opponentId)?.net ?? null;
    rows.push({
      gameId: game.id,
      date: game.date ?? null,
      opponentId,
      opponentName: opponentNameFor(opponentId, game, teamsById),
      opponentNet,
      location,
      status: game.status,
      result,
      teamScore: (isHome ? game.homeScore : game.awayScore) ?? null,
      opponentScore: (isHome ? game.awayScore : game.homeScore) ?? null,
      quad: result ? quadForNet(location, opponentNet) : null,
    });
  }
  rows.sort((left, right) => (left.date ?? "").localeCompare(right.date ?? "") || left.gameId.localeCompare(right.gameId));
  return rows;
}

export function gamesForQuad(rows: CbbTeamGameView[], quad: CbbQuad): CbbTeamGameView[] {
  return rows.filter((row) => row.quad === quad);
}

export function computedQuadRecord(rows: CbbTeamGameView[], quad: CbbQuad): QuadRecord {
  const listed = gamesForQuad(rows, quad);
  return {
    wins: listed.filter((row) => row.result === "W").length,
    losses: listed.filter((row) => row.result === "L").length,
  };
}
