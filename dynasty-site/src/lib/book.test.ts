import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addBookSeason,
  applyScore,
  blankSeason,
  coachingTree,
  contrastRatio,
  displayTrophies,
  formatMark,
  markVsCoach,
  markVsTeam,
  recordBoard,
  rosterColumns,
  schedulePaint,
  schedulePlayoffs,
  seasonMark,
  teamPalette,
} from "./book";
import { emptyDynasty, importDynastyJson, normalizeDynasty } from "./dynasty";
import { CONFERENCES, TEAMS, teamById } from "./teams";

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
  assert.equal(season.awards.length, 0);
  assert.equal(season.records.length, 1);
  assert.equal(season.records[0].label, "");
  assert.equal(season.records[0].player, "");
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
  assert.equal(palette.ink, "#ffffff");
  assert.ok(contrastRatio(palette.ink, palette.primary) >= 4.5);
  const irish = teamPalette(teamById("87"));
  assert.equal(irish.ink, "#c99700");
  const sooners = schedulePaint(teamById("201")!);
  assert.equal(sooners.background, "#990000");
  assert.equal(sooners.color, "#ffffff");
  assert.ok(contrastRatio(sooners.color, sooners.background) >= 4.5);
  for (const school of TEAMS) {
    const colors = teamPalette(school);
    const row = schedulePaint(school);
    assert.ok(contrastRatio(colors.ink, colors.primary) >= 4.5, school.name);
    assert.ok(contrastRatio(row.color, row.background) >= 4.5, `${school.name} row`);
  }
});

test("team records add every season, not only the one on screen", () => {
  const first = blankSeason(2027, "a");
  const second = blankSeason(2028, "b");
  first.games[0] = { ...first.games[0], opponentId: "201", opponent: "Oklahoma", result: "W" };
  second.games[0] = { ...second.games[0], opponentId: "201", opponent: "Oklahoma", result: "L" };
  const sec = recordBoard([first, second]).find((column) => column.conference === "SEC");
  assert.equal(formatMark(sec ?? { wins: 0, losses: 0 }), "1-1");
  assert.equal(sec?.schools[0]?.name, "Oklahoma");
});

test("next season closes the latest year even while an older one is open", () => {
  const state = emptyDynasty();
  const rolled = addBookSeason(state);
  const lookingBack = { ...rolled, bookIndex: 0 };
  const again = addBookSeason(lookingBack);
  assert.equal(again.seasons.length, 3);
  assert.equal(again.rosterHistory.at(-1)?.year, rolled.seasons.at(-1)?.year);
  assert.equal(again.bookIndex, 2);
});

test("a score updates the record against that coach and that team", () => {
  const season = blankSeason(2027, "s");
  season.games[0] = applyScore(
    { ...season.games[0], opponentId: "201", opponent: "Oklahoma", opponentCoach: "Venables" },
    "28-38",
  );
  season.games[1] = applyScore(
    { ...season.games[1], opponentId: "201", opponent: "Oklahoma", opponentCoach: "Venables" },
    "31-17",
  );
  assert.equal(season.games[0].result, "L");
  assert.equal(season.games[1].result, "W");
  assert.equal(formatMark(markVsTeam([season], season.games[0])), "1-1");
  assert.equal(formatMark(markVsCoach([season], "Venables")), "1-1");
  const bye = applyScore({ ...season.games[2], opponentId: "bye", opponent: "Bye", opponentCoach: "Nobody" }, "7-0");
  season.games[2] = bye;
  assert.equal(bye.result, "");
  assert.equal(formatMark(markVsCoach([season], "Nobody")), "0-0");
});

test("advancing the season ages eligibility and holds commits until then", () => {
  const state = emptyDynasty();
  state.roster = [
    { id: "a", position: "QB", name: "Starter", nil: "1", overall: "80", seasonsLeft: 2, depth: 1, committedNext: false, portal: false },
    { id: "b", position: "WR", name: "Signee", nil: "", overall: "70", seasonsLeft: 4, depth: 1, committedNext: true, portal: true },
  ];
  const next = addBookSeason(state);
  assert.equal(next.seasons.length, 2);
  assert.equal(next.roster.find((player) => player.id === "a")?.seasonsLeft, 1);
  const signee = next.roster.find((player) => player.id === "b");
  assert.equal(signee?.committedNext, false);
  assert.equal(signee?.seasonsLeft, 4);
  assert.equal(next.rosterHistory[0]?.year, state.seasons[0].year);
  assert.deepEqual(next.rosterHistory[0]?.players.map((player) => player.name), ["Starter"]);
});

test("a season award and a playoff score show up without typing them again", () => {
  const state = emptyDynasty();
  const season = state.seasons[0];
  season.teamId = "251";
  season.hc = "Sark";
  season.awards = [{ id: "aw1", honor: "Heisman", player: "Smith" }];
  season.games = season.games.map((game) =>
    game.label === "CFP Quarterfinal"
      ? { ...game, opponentId: "333", opponent: "Alabama", opponentCoach: "DeBoer", score: "24-21", result: "W" as const }
      : game,
  );
  state.roster = [
    { id: "a", position: "QB", name: "Starter", nil: "", overall: "88", seasonsLeft: 2, depth: 1, committedNext: false, portal: false },
    { id: "b", position: "WR", name: "Signee", nil: "", overall: "74", seasonsLeft: 4, depth: 1, committedNext: true, portal: false },
  ];
  const titles = displayTrophies(state).map((trophy) => `${trophy.title}:${trophy.player}`);
  assert.ok(titles.includes("Heisman:Smith"));
  assert.equal(state.trophies.length, 0);
  const bracket = schedulePlayoffs(state).find((item) => item.year === season.year);
  const quarter = bracket?.games.find((game) => game.round === "Quarterfinal");
  assert.equal(quarter?.fromSchedule, true);
  assert.equal(quarter?.teamA, "Texas");
  assert.equal(quarter?.teamB, "Alabama");
  assert.equal(quarter?.scoreA, "24");
  assert.equal(quarter?.scoreB, "21");
  assert.equal(bracket?.games.some((game) => game.round === "First round"), false);
  const columns = rosterColumns(state);
  assert.deepEqual(
    columns.find((column) => column.title === String(season.year))?.players.map((player) => player.name),
    ["Starter"],
  );
  assert.deepEqual(
    columns.find((column) => column.title === `Committed for ${season.year + 1}`)?.players.map((player) => player.name),
    ["Signee"],
  );
  assert.equal(coachingTree(state.seasons).rows.find((row) => row.role === "HC")?.cells[0]?.name, "Sark");
  const board = recordBoard(state.seasons).flatMap((column) => column.schools);
  assert.equal(board.find((school) => school.name === "Alabama")?.wins, 1);
});

test("a logged title is the only trophy that appears on its own", () => {
  const state = emptyDynasty();
  state.seasons[0].games = state.seasons[0].games.map((game) =>
    game.label === "CFP National Championship" ? { ...game, result: "W", score: "31-28" } : game,
  );
  const titles = displayTrophies(state).map((trophy) => trophy.title);
  assert.deepEqual(titles, ["National Championship"]);
  assert.equal(state.trophies.length, 0);
});

test("opponent choices are FBS schools", () => {
  assert.ok(TEAMS.length > 100);
  assert.ok(TEAMS.every((team) => (CONFERENCES as readonly string[]).includes(team.conference)));
  assert.equal(TEAMS.some((team) => team.name === "North Dakota State"), false);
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
