import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyDynasty } from "./dynasty";
import { applyDepthRoster, chartPosition, draftDepthChart, parseDepthChart, shiftDepth } from "./depth-chart";
import type { RosterPlayer } from "./book";

const chart = `
OFFENSE
QB 12 John Smith 88 SR
QB 7 Pat Jones 76 SO
HB Mike Hill 91 JR
WR Alex Lee 84
LT
Chris Young 79
`;

test("old linebacker labels map onto Sam, Mike, and Will", () => {
  assert.equal(chartPosition("LOLB"), "Sam");
  assert.equal(chartPosition("MLB"), "Mike");
  assert.equal(chartPosition("ROLB"), "Will");
  assert.equal(chartPosition("sam"), "Sam");
  assert.equal(chartPosition("MIKE"), "Mike");
  assert.equal(chartPosition("Will"), "Will");
  const rows = parseDepthChart("LOLB Cam Reed 84\nMLB Joe Beck 86\nROLB Ty Cole 81");
  assert.deepEqual(
    rows.map((row) => row.position),
    ["Sam", "Mike", "Will"],
  );
});

test("a redshirt class is years after this season, and a used redshirt", () => {
  const rows = parseDepthChart("QB Sam Brooks 86 R-SR\nWR Ty Wells 90 RS");
  assert.equal(rows[0]?.seasonsLeft, 0);
  assert.equal(rows[0]?.redshirt, "used");
  assert.equal(rows[1]?.name, "Ty Wells");
  assert.equal(rows[1]?.redshirt, "this-year");
  assert.equal(rows[1]?.seasonsLeft, null);
});

test("a depth chart picture's text becomes players in order", () => {
  const rows = parseDepthChart(chart);
  assert.deepEqual(
    rows.map((row) => [row.position, row.depth, row.name, row.overall, row.seasonsLeft]),
    [
      ["QB", 1, "John Smith", "88", 0],
      ["QB", 2, "Pat Jones", "76", 2],
      ["HB", 1, "Mike Hill", "91", 1],
      ["WR", 1, "Alex Lee", "84", null],
      ["LT", 1, "Chris Young", "79", null],
    ],
  );
});

test("a read chart keeps NIL already on a matching player and replaces the rest", () => {
  const state = emptyDynasty();
  state.roster = [
    player("a", "QB", "John Smith", { nil: "2.5", seasonsLeft: 2, depth: 1 }),
    player("b", "WR", "Signee", { committedNext: true, depth: 1 }),
  ];
  const draft = draftDepthChart(state.roster, chart);
  assert.equal(draft.find((item) => item.name === "John Smith")?.nil, "2.5");
  assert.equal(draft.find((item) => item.name === "John Smith")?.overall, "88");
  const next = applyDepthRoster(state, { kind: "live" }, draft);
  assert.deepEqual(
    next.roster.filter((item) => !item.committedNext).map((item) => `${item.position}${item.depth} ${item.name}`),
    ["QB1 John Smith", "QB2 Pat Jones", "HB1 Mike Hill", "WR1 Alex Lee", "LT1 Chris Young"],
  );
  assert.equal(next.roster.find((item) => item.name === "Signee")?.committedNext, true);
});

test("a past year chart replaces that snapshot only", () => {
  const state = emptyDynasty();
  state.roster = [player("a", "QB", "Starter", { depth: 1 })];
  const next = applyDepthRoster(state, { kind: "year", year: 2026 }, [player("b", "HB", "Old Back", { depth: 1 })]);
  assert.equal(next.roster[0]?.name, "Starter");
  assert.equal(next.rosterHistory[0]?.year, 2026);
  assert.equal(next.rosterHistory[0]?.players[0]?.name, "Old Back");
});

test("moving a player changes depth order inside the position", () => {
  const players = [player("a", "QB", "John Smith", { depth: 1 }), player("b", "QB", "Pat Jones", { depth: 2 })];
  const shifted = shiftDepth(players, "b", -1);
  assert.deepEqual(
    shifted.map((item) => `${item.depth} ${item.name}`),
    ["2 John Smith", "1 Pat Jones"],
  );
});

function player(id: string, position: string, name: string, extra: Partial<RosterPlayer> = {}): RosterPlayer {
  return {
    id,
    position,
    name,
    nil: "",
    overall: "",
    seasonsLeft: null,
    redshirt: "none",
    depth: 1,
    committedNext: false,
    portal: false,
    fromSchool: "",
    classYear: null,
    departure: null,
    ...extra,
  };
}
