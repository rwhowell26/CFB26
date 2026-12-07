import type { CbbPlayedGame, CbbTeam } from "./cbb-types";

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
