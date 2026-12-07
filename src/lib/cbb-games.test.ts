import assert from "node:assert/strict";
import { test } from "node:test";
import { formatLastResult, lastPlayedGame } from "./cbb-games";
import type { CbbPlayedGame, CbbTeam } from "./cbb-types";

function game(partial: Partial<CbbPlayedGame> & Pick<CbbPlayedGame, "id">): CbbPlayedGame {
  return {
    homeTeamId: "duke",
    awayTeamId: "unc",
    winnerId: "duke",
    status: "final",
    ...partial,
  };
}

function team(id: string, shortName = id): CbbTeam {
  return {
    id,
    name: shortName,
    shortName,
    abbreviation: shortName.slice(0, 3).toUpperCase(),
    conference: "ACC",
    logo: null,
    color: null,
    alternateColor: null,
    wins: 10,
    losses: 2,
  };
}

test("lastPlayedGame picks the latest final by date", () => {
  const games = [
    game({ id: "old", date: "2026-11-01T00:00:00Z", winnerId: "unc" }),
    game({ id: "new", date: "2026-12-01T00:00:00Z", homeTeamId: "duke", awayTeamId: "wake", winnerId: "duke" }),
    game({ id: "future", date: "2026-12-15T00:00:00Z", status: "scheduled", winnerId: null }),
  ];
  assert.equal(lastPlayedGame("duke", games)?.id, "new");
});

test("lastPlayedGame falls back to list order when dates are missing", () => {
  const games = [
    game({ id: "first", date: null }),
    game({ id: "second", date: null, awayTeamId: "wake" }),
  ];
  assert.equal(lastPlayedGame("duke", games)?.id, "second");
});

test("formatLastResult uses vs at home and @ on the road", () => {
  const teams = new Map([
    ["duke", team("duke", "Duke")],
    ["unc", team("unc", "North Carolina")],
    ["wake", team("wake", "Wake Forest")],
  ]);
  assert.equal(
    formatLastResult("duke", game({ id: "h", homeTeamId: "duke", awayTeamId: "unc", winnerId: "duke" }), teams),
    "W vs North Carolina",
  );
  assert.equal(
    formatLastResult(
      "duke",
      game({ id: "a", homeTeamId: "wake", awayTeamId: "duke", winnerId: "wake" }),
      teams,
    ),
    "L @ Wake Forest",
  );
});
