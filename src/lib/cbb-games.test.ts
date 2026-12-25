import assert from "node:assert/strict";
import { test } from "node:test";
import {
  computedQuadRecord,
  formatLastResult,
  gameLocation,
  gamesForCbbTeam,
  gamesForQuad,
  lastPlayedGame,
  locLabel,
  quadForNet,
} from "./cbb-games";
import { emptyMetrics } from "./cbb-metrics";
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

test("NCAA NET quadrants follow home/neutral/away cutoffs", () => {
  assert.equal(quadForNet("home", 1), 1);
  assert.equal(quadForNet("home", 30), 1);
  assert.equal(quadForNet("home", 31), 2);
  assert.equal(quadForNet("home", 75), 2);
  assert.equal(quadForNet("home", 76), 3);
  assert.equal(quadForNet("home", 135), 3);
  assert.equal(quadForNet("home", 136), 4);
  assert.equal(quadForNet("neutral", 50), 1);
  assert.equal(quadForNet("neutral", 51), 2);
  assert.equal(quadForNet("neutral", 100), 2);
  assert.equal(quadForNet("neutral", 101), 3);
  assert.equal(quadForNet("away", 75), 1);
  assert.equal(quadForNet("away", 76), 2);
  assert.equal(quadForNet("away", 135), 2);
  assert.equal(quadForNet("away", 136), 3);
  assert.equal(quadForNet("away", 241), 4);
  assert.equal(quadForNet("home", null), 4);
  assert.equal(quadForNet("away", undefined), 4);
});

test("neutralSite games are n even when ESPN still labels a home team", () => {
  assert.equal(gameLocation("duke", game({ id: "n", neutralSite: true })), "neutral");
  assert.equal(locLabel("neutral"), "n");
  assert.equal(gameLocation("duke", game({ id: "h" })), "home");
  assert.equal(gameLocation("duke", game({ id: "a", homeTeamId: "unc", awayTeamId: "duke" })), "away");
});

test("gamesForCbbTeam lists Q1 opponents and names non-D1 teams from the feed", () => {
  const teams = new Map([
    ["duke", team("duke", "Duke")],
    ["msu", team("msu", "Michigan State")],
  ]);
  const metrics = new Map([
    ["duke", { ...emptyMetrics("duke"), net: 2 }],
    ["msu", { ...emptyMetrics("msu"), net: 8 }],
  ]);
  const games = [
    game({
      id: "q1",
      date: "2026-11-11T00:00:00Z",
      homeTeamId: "duke",
      awayTeamId: "msu",
      winnerId: "msu",
      neutralSite: true,
      homeScore: 73,
      awayScore: 79,
    }),
    game({
      id: "q4",
      date: "2026-11-02T00:00:00Z",
      homeTeamId: "duke",
      awayTeamId: "army",
      winnerId: "duke",
      homeScore: 84,
      awayScore: 50,
      awayName: "Army",
    }),
    game({
      id: "future",
      date: "2026-12-20T00:00:00Z",
      homeTeamId: "unc",
      awayTeamId: "duke",
      status: "scheduled",
      winnerId: null,
    }),
  ];
  const rows = gamesForCbbTeam("duke", games, teams, metrics);
  assert.deepEqual(
    rows.map((row) => [row.gameId, row.quad, row.opponentName, row.result, row.location]),
    [
      ["q4", 4, "Army", "W", "home"],
      ["q1", 1, "Michigan State", "L", "neutral"],
      ["future", null, "Opp", null, "away"],
    ],
  );
  const q1 = gamesForQuad(rows, 1);
  assert.equal(q1.length, 1);
  assert.equal(q1[0]?.opponentName, "Michigan State");
  assert.deepEqual(computedQuadRecord(rows, 1), { wins: 0, losses: 1 });
  assert.deepEqual(computedQuadRecord(rows, 4), { wins: 1, losses: 0 });
});
