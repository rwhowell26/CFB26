import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyCbbGameOverrides,
  applyCbbRecordOverrides,
  isLsuUlmGame,
  LSU_CBB_ID,
  ULM_CBB_ID,
} from "./cbb-overrides.ts";
import type { CbbPlayedGame, CbbTeam } from "./cbb-types.ts";

function game(home: string, away: string, winnerId: string | null, extras: Partial<CbbPlayedGame> = {}): CbbPlayedGame {
  return {
    id: `${home}-${away}`,
    homeTeamId: home,
    awayTeamId: away,
    winnerId,
    status: "final",
    ...extras,
  };
}

function team(id: string, wins: number, losses: number): CbbTeam {
  return {
    id,
    name: id,
    shortName: id,
    abbreviation: id,
    conference: "SEC",
    logo: null,
    color: null,
    alternateColor: null,
    wins,
    losses,
  };
}

test("LSU vs ULM is recognized regardless of home or away", () => {
  assert.equal(isLsuUlmGame(game(LSU_CBB_ID, ULM_CBB_ID, LSU_CBB_ID)), true);
  assert.equal(isLsuUlmGame(game(ULM_CBB_ID, LSU_CBB_ID, LSU_CBB_ID)), true);
  assert.equal(isLsuUlmGame(game(LSU_CBB_ID, "2", LSU_CBB_ID)), false);
});

test("forfeit override books ULM as the winner of the LSU game", () => {
  const [overridden] = applyCbbGameOverrides([game(LSU_CBB_ID, ULM_CBB_ID, LSU_CBB_ID)]);
  assert.equal(overridden?.winnerId, ULM_CBB_ID);
  assert.equal(overridden?.status, "final");
});

test("records flip LSU to a loss and ULM to a win while ESPN still has LSU winning", () => {
  const teams = applyCbbRecordOverrides(
    [team(LSU_CBB_ID, 9, 0), team(ULM_CBB_ID, 2, 7), team("2", 8, 1)],
    [game(LSU_CBB_ID, ULM_CBB_ID, LSU_CBB_ID)],
  );
  assert.deepEqual(
    teams.map((row) => [row.id, row.wins, row.losses]),
    [
      [LSU_CBB_ID, 8, 1],
      [ULM_CBB_ID, 3, 6],
      ["2", 8, 1],
    ],
  );
});

test("records stay put once ESPN books the forfeit as a ULM win", () => {
  const teams = applyCbbRecordOverrides(
    [team(LSU_CBB_ID, 8, 1), team(ULM_CBB_ID, 3, 6)],
    [game(LSU_CBB_ID, ULM_CBB_ID, ULM_CBB_ID)],
  );
  assert.equal(teams[0]?.wins, 8);
  assert.equal(teams[0]?.losses, 1);
  assert.equal(teams[1]?.wins, 3);
  assert.equal(teams[1]?.losses, 6);
});

test("records still flip if the LSU-ULM game is missing from the ESPN payload", () => {
  const teams = applyCbbRecordOverrides([team(LSU_CBB_ID, 9, 0), team(ULM_CBB_ID, 2, 7)], []);
  assert.equal(teams[0]?.wins, 8);
  assert.equal(teams[0]?.losses, 1);
  assert.equal(teams[1]?.wins, 3);
  assert.equal(teams[1]?.losses, 6);
});
