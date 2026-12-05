import type { CbbPlayedGame, CbbTeam } from "./cbb-types";

/** ESPN men's basketball IDs. */
export const LSU_CBB_ID = "99";
export const ULM_CBB_ID = "2433";

export function isLsuUlmGame(game: Pick<CbbPlayedGame, "homeTeamId" | "awayTeamId">): boolean {
  const ids = new Set([game.homeTeamId, game.awayTeamId]);
  return ids.has(LSU_CBB_ID) && ids.has(ULM_CBB_ID);
}

/**
 * SEC ruling: LSU forfeits its Nov 18, 2026 on-court win over UL Monroe (79-67).
 * ESPN still lists LSU as the winner; treat it as a ULM win.
 */
export function applyCbbGameOverrides(games: CbbPlayedGame[]): CbbPlayedGame[] {
  return games.map((game) => {
    if (!isLsuUlmGame(game)) return game;
    return { ...game, status: "final", winnerId: ULM_CBB_ID };
  });
}

/** Flip ESPN W-L until the standings feed itself books the forfeit. */
export function applyCbbRecordOverrides(teams: CbbTeam[], espnGames: CbbPlayedGame[]): CbbTeam[] {
  const game = espnGames.find(isLsuUlmGame);
  if (game?.winnerId === ULM_CBB_ID) return teams;
  return teams.map((team) => {
    if (team.id === LSU_CBB_ID) {
      return { ...team, wins: Math.max(0, team.wins - 1), losses: team.losses + 1 };
    }
    if (team.id === ULM_CBB_ID) {
      return { ...team, wins: team.wins + 1, losses: Math.max(0, team.losses - 1) };
    }
    return team;
  });
}
