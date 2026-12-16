import assert from "node:assert/strict";
import { test } from "node:test";
import {
  blankSeason,
  formatMark,
  recordBoard,
  seasonMark,
  teamPalette,
} from "./book";
import { emptyDynasty, importDynastyJson, normalizeDynasty } from "./dynasty";
import { teamById } from "./teams";

test("a new season sheet has the format and none of the old roster", () => {
  const season = blankSeason();
  const names = [
    ...season.offense.map((slot) => slot.name),
    ...season.defense.map((slot) => slot.name),
    ...season.leaders.map((leader) => leader.player),
    ...season.awards.map((award) => award.player),
    season.hc,
    season.oc,
    season.dc,
  ];
  assert.ok(names.every((name) => name === ""));
  assert.equal(season.games[0].label, "Week 1");
  assert.equal(season.games.at(-1)?.label, "CFP National Championship");
  assert.equal(season.offense[0].position, "QB");
  assert.equal(season.defense[0].position, "LE");
  assert.equal(JSON.stringify(season).includes("UTEP"), false);
  assert.equal(JSON.stringify(season).includes("Skyler"), false);
});

test("results fill the header and the conference board without counting a bye", () => {
  const season = blankSeason(2027, "s");
  season.teamId = "251";
  season.games[0] = { ...season.games[0], opponent: "Oklahoma", result: "W", conference: true };
  season.games[1] = { ...season.games[1], opponent: "Bye Week", result: "W" };
  season.games[2] = { ...season.games[2], opponent: "5 Notre Dame", result: "L" };
  const mark = seasonMark(season);
  assert.equal(formatMark(mark.overall), "1-1");
  assert.equal(formatMark(mark.conference), "1-0");
  const board = recordBoard([season]);
  const sec = board.find((column) => column.conference === "SEC");
  const independent = board.find((column) => column.conference === "Independent");
  assert.equal(formatMark(sec ?? { wins: 0, losses: 0 }), "1-0");
  assert.equal(sec?.schools[0]?.name, "Oklahoma");
  assert.equal(independent?.schools[0]?.name, "Notre Dame");
  assert.equal(board.some((column) => column.conference === "ACC" && column.wins === 0), true);
});

test("team colors come from the selected school", () => {
  const texas = teamById("251");
  const palette = teamPalette(texas);
  assert.equal(palette.primary, "#af5c37");
  assert.notEqual(palette.primary, "#ffffff");
  assert.equal(teamPalette(null).primary, "#1f6b45");
});

test("an older backup opens as a blank book", () => {
  const state = importDynastyJson('{"school":"Tulane","role":"OC","recruits":[]}');
  assert.equal(state.seasons.length, 1);
  assert.equal(state.role, "OC");
  assert.equal(state.school, "Tulane");
  assert.equal(state.seasons[0].teamId, teamById(state.seasons[0].teamId)?.id);
  assert.ok(state.seasons[0].offense.every((slot) => slot.name === ""));
  assert.equal(normalizeDynasty({ recruits: [] }).seasons[0].year, emptyDynasty().seasons[0].year);
});
