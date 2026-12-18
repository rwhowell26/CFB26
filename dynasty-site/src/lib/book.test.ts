import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addBookSeason,
  eligibilityNote,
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
  addRecruit,
  markDeparture,
  playerHappened,
  playerOrigin,
  recruitingBoard,
  seasonHeader,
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
  assert.equal(season.games.filter((game) => game.label.startsWith("Week ")).length, 14);
  assert.equal(season.games.some((game) => game.label === "Week 15"), false);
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
    { id: "a", position: "QB", name: "Starter", nil: "1", overall: "80", seasonsLeft: 2, redshirt: "none", depth: 1, committedNext: false, portal: false, fromSchool: "", classYear: null, departure: null },
    { id: "b", position: "WR", name: "Signee", nil: "", overall: "70", seasonsLeft: 4, redshirt: "none", depth: 1, committedNext: true, portal: true, fromSchool: "Alabama", classYear: 2028, departure: null },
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
    { id: "a", position: "QB", name: "Starter", nil: "", overall: "88", seasonsLeft: 2, redshirt: "none", depth: 1, committedNext: false, portal: false, fromSchool: "", classYear: null, departure: null },
    { id: "b", position: "WR", name: "Signee", nil: "", overall: "74", seasonsLeft: 4, redshirt: "none", depth: 1, committedNext: true, portal: false, fromSchool: "", classYear: 2028, departure: null },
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

test("the first-tab header is the team, the record, the coach, and the year", () => {
  const season = blankSeason(2027, "s");
  season.teamId = "251";
  season.hc = "Sark";
  season.games[0] = { ...season.games[0], opponent: "Oklahoma", result: "W" };
  const header = seasonHeader(season);
  assert.equal(header.team, "Texas Longhorns");
  assert.equal(header.record, "1-0");
  assert.equal(header.coach, "Sark");
  assert.equal(header.year, 2027);
  season.role = "OC";
  season.oc = "Reed";
  assert.equal(seasonHeader(season).coach, "Reed");
});

test("zero years remaining is this season, and a redshirt year does not spend one", () => {
  const state = emptyDynasty();
  state.roster = [
    { id: "senior", position: "QB", name: "Senior", nil: "", overall: "90", seasonsLeft: 0, redshirt: "none", depth: 1, committedNext: false, portal: false, fromSchool: "", classYear: null, departure: null },
    { id: "redshirt", position: "WR", name: "Redshirt", nil: "", overall: "80", seasonsLeft: 0, redshirt: "this-year", depth: 1, committedNext: false, portal: false, fromSchool: "", classYear: null, departure: null },
    { id: "junior", position: "HB", name: "Junior", nil: "", overall: "84", seasonsLeft: 1, redshirt: "used", depth: 1, committedNext: false, portal: false, fromSchool: "", classYear: null, departure: null },
  ];
  assert.equal(eligibilityNote(state.roster[0]), "Last year");
  assert.equal(eligibilityNote(state.roster[1]), "Redshirting · this year does not count");
  const next = addBookSeason(state, [{ playerId: "senior", drafted: true, round: "3" }]);
  assert.equal(next.roster.some((player) => player.id === "senior"), false);
  assert.equal(playerHappened(next.departed.find((player) => player.id === "senior")!), "Drafted, round 3");
  const kept = next.roster.find((player) => player.id === "redshirt");
  assert.equal(kept?.seasonsLeft, 0);
  assert.equal(kept?.redshirt, "used");
  assert.equal(eligibilityNote(kept!), "Last year");
  assert.equal(next.roster.find((player) => player.id === "junior")?.seasonsLeft, 0);
  const plain = emptyDynasty();
  plain.roster = [state.roster[0]];
  const unmarked = addBookSeason(plain);
  assert.equal(playerHappened(unmarked.departed[0]!), "Not drafted");
});

test("a recruiting class keeps the portal school and what happened to each player", () => {
  let state = emptyDynasty();
  state = addRecruit(state, "WR", "portal");
  state = addRecruit(state, "QB", "high-school");
  const portalId = state.roster.find((player) => player.portal)?.id ?? "";
  const localId = state.roster.find((player) => !player.portal)?.id ?? "";
  state = {
    ...state,
    roster: state.roster.map((player) => {
      if (player.id === portalId) return { ...player, name: "Portal Kid", fromSchool: "Alabama" };
      if (player.id === localId) return { ...player, name: "Local" };
      return player;
    }),
  };
  assert.equal(state.roster[0]?.classYear, state.seasons[0].year + 1);
  state = addBookSeason(state);
  state = markDeparture(state, portalId, { kind: "school", school: "Georgia" });
  assert.equal(state.roster.some((player) => player.id === portalId), false);
  assert.equal(state.departed[0]?.fromSchool, "Alabama");
  const board = recruitingBoard(state);
  const klass = board.find((item) => item.title.endsWith("recruiting class"));
  const gone = klass?.players.find((player) => player.name === "Portal Kid");
  const stayed = klass?.players.find((player) => player.name === "Local");
  assert.equal(playerOrigin(gone!), "Portal from Alabama");
  assert.equal(playerHappened(gone!), "Transferred to Georgia");
  assert.equal(playerOrigin(stayed!), "High school");
  assert.equal(playerHappened(stayed!), "On the roster");
  state = markDeparture(state, localId, { kind: "draft", round: "2" });
  const after = recruitingBoard(state).find((item) => item.title.endsWith("recruiting class"));
  assert.equal(playerHappened(after?.players.find((player) => player.name === "Local")!), "Drafted, round 2");
});

test("a saved linebacker keeps his spot under the new name", () => {
  const state = normalizeDynasty({
    recruits: [],
    roster: [
      { id: "sam", position: "LOLB", name: "Cam" },
      { id: "mike", position: "MLB", name: "Joe" },
      { id: "will", position: "ROLB", name: "Ty" },
    ],
    seasons: [{ defense: [{}, {}, {}, {}, {}, {}, { position: "LOLB", name: "Cam" }, { position: "MLB", name: "Joe" }, { position: "ROLB", name: "Ty" }] }],
  });
  assert.deepEqual(
    state.roster.map((player) => `${player.name} ${player.position}`),
    ["Cam Sam", "Joe Mike", "Ty Will"],
  );
  assert.equal(state.seasons[0]?.defense[6]?.position, "Sam");
  assert.equal(state.seasons[0]?.defense[7]?.position, "Mike");
  assert.equal(state.seasons[0]?.defense[8]?.position, "Will");
  assert.equal(state.seasons[0]?.defense[6]?.name, "Cam");
});

test("a saved week 15 drops off and the later games stay put", () => {
  const weeks = Array.from({ length: 15 }, (_, index) => ({
    id: `s-w${index + 1}`,
    label: `Week ${index + 1}`,
    opponentId: index === 0 ? "201" : index === 14 ? "333" : "",
    opponent: index === 0 ? "Oklahoma" : index === 14 ? "Alabama" : "",
  }));
  const state = normalizeDynasty({
    recruits: [],
    seasons: [
      {
        id: "s",
        games: [...weeks, { id: "s-ccg", label: "Conference Championship", opponentId: "251", opponent: "Texas", score: "21-14", result: "W" }],
      },
    ],
  });
  const games = state.seasons[0].games;
  assert.equal(games.some((game) => game.label === "Week 15"), false);
  assert.equal(games.find((game) => game.label === "Week 1")?.opponent, "Oklahoma");
  assert.equal(games.find((game) => game.label === "Conference Championship")?.opponent, "Texas");
  assert.equal(games.find((game) => game.label === "Conference Championship")?.result, "W");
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
