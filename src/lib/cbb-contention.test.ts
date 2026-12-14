import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyContentionMove,
  applyContentionMoves,
  conferenceExpectedOneBid,
  conferenceLeaderAverages,
  contentionCandidates,
  contentionListIds,
  contentionMoves,
  contentionRosterIds,
  fieldReasonLabel,
  groupContentionByConference,
  projectionContentionIds,
  withCandidateReasons,
} from "./cbb-contention";
import type { FieldAssignment } from "./cbb-bracket";
import { emptyMetrics } from "./cbb-metrics";
import { CONTENTION_WITHIN } from "./cbb-season";
import type { CbbSnapshot, CbbTeam, CbbTeamMetrics } from "./cbb-types";

function team(id: string, conference: string): CbbTeam {
  return {
    id,
    name: id,
    shortName: id,
    abbreviation: id.slice(0, 3).toUpperCase(),
    conference,
    logo: null,
    color: null,
    alternateColor: null,
    wins: 10,
    losses: 2,
  };
}

function metrics(id: string, rank: number): CbbTeamMetrics {
  return {
    ...emptyMetrics(id),
    sor: rank,
    kpi: rank,
    wab: rank,
    kenpom: rank,
    bpi: rank,
    torvik: rank,
  };
}

function snapshot(partial: Partial<CbbSnapshot> = {}): CbbSnapshot {
  return {
    id: "snap",
    createdAt: "2026-11-13T00:00:00.000Z",
    label: "Nov 13, 2026",
    sCurve: [],
    atLargeIds: [],
    autoBidByConference: {},
    firstFourOut: [],
    nextFourOut: [],
    recommendedIds: [],
    ...partial,
  };
}

test("projection includes field, reserved auto-bids, First 4 Out, and Next 4 Out", () => {
  const ids = projectionContentionIds(
    snapshot({
      atLargeIds: ["duke", "unc"],
      autoBidByConference: { ACC: "duke", SoCon: "furman" },
      firstFourOut: ["seton"],
      nextFourOut: ["vcu"],
    }),
  );
  assert.deepEqual([...ids.field].sort(), ["duke", "furman", "unc"]);
  assert.ok(ids.firstFourOut.has("seton"));
  assert.ok(ids.nextFourOut.has("vcu"));
  assert.equal(ids.all.size, 5);
});

test("conference teammates within 50 of the leader are in contention", () => {
  const teams = [
    team("leader", "SEC"),
    team("close", "SEC"),
    team("edge", "SEC"),
    team("out", "SEC"),
    team("other", "ACC"),
  ];
  const map = new Map<string, CbbTeamMetrics>([
    ["leader", metrics("leader", 10)],
    ["close", metrics("close", 40)],
    ["edge", metrics("edge", 10 + CONTENTION_WITHIN)],
    ["out", metrics("out", 10 + CONTENTION_WITHIN + 1)],
    ["other", metrics("other", 12)],
  ]);
  const rows = contentionCandidates(teams, map, null);
  const ids = rows.map((row) => row.teamId);
  assert.ok(ids.includes("leader"));
  assert.ok(ids.includes("close"));
  assert.ok(ids.includes("edge"));
  assert.ok(!ids.includes("out"));
  assert.ok(ids.includes("other"));
  assert.equal(rows.find((row) => row.teamId === "close")?.conferenceGap, 30);
  assert.deepEqual(rows.find((row) => row.teamId === "close")?.reasons, ["conference"]);
});

test("eliminated teams are omitted from contention even if they were on the last projection", () => {
  const teams = [
    team("duke", "ACC"),
    team("unc", "ACC"),
    team("wake", "ACC"),
    team("bubble", "A-10"),
  ];
  const map = new Map<string, CbbTeamMetrics>([
    ["duke", metrics("duke", 5)],
    ["unc", metrics("unc", 20)],
    ["wake", metrics("wake", 40)],
    ["bubble", metrics("bubble", 80)],
  ]);
  const rows = contentionCandidates(
    teams,
    map,
    snapshot({
      atLargeIds: ["duke", "wake"],
      firstFourOut: ["unc"],
      nextFourOut: ["bubble"],
    }),
    undefined,
    ["wake", "bubble"],
  );
  const ids = rows.map((row) => row.teamId);
  assert.ok(ids.includes("duke"));
  assert.ok(ids.includes("unc"));
  assert.ok(!ids.includes("wake"));
  assert.ok(!ids.includes("bubble"));
  assert.equal(conferenceLeaderAverages(teams, map, ["duke"]).get("ACC")?.teamId, "unc");
});

test("eliminated teams stay off the roster and do not create add or drop moves", () => {
  assert.deepEqual(contentionRosterIds(["keep", "out"], ["keep", "out", "stale"], ["out"]), ["keep", "stale"]);
  const moves = contentionMoves(["keep", "out", "add"], ["keep", "out"], ["out"]);
  assert.deepEqual(
    moves.map((move) => `${move.kind}:${move.teamId}`).sort(),
    ["add:add"],
  );
});

test("conference-chase skips multi-bid leagues from a saved projection", () => {
  const teams = [
    team("duke", "ACC"),
    team("unc", "ACC"),
    team("wake", "ACC"),
    team("furman", "SoCon"),
    team("wofford", "SoCon"),
  ];
  const map = new Map<string, CbbTeamMetrics>([
    ["duke", metrics("duke", 5)],
    ["unc", metrics("unc", 20)],
    ["wake", metrics("wake", 40)],
    ["furman", metrics("furman", 80)],
    ["wofford", metrics("wofford", 90)],
  ]);
  const rows = contentionCandidates(
    teams,
    map,
    snapshot({
      atLargeIds: ["duke", "unc"],
      autoBidByConference: { ACC: "duke", SoCon: "furman" },
    }),
  );
  const ids = rows.map((row) => row.teamId);
  assert.ok(ids.includes("duke"));
  assert.ok(ids.includes("unc"));
  assert.ok(!ids.includes("wake"));
  assert.ok(ids.includes("furman"));
  assert.ok(ids.includes("wofford"));
  assert.ok(rows.find((row) => row.teamId === "wofford")?.reasons.includes("conference"));
  assert.equal(conferenceExpectedOneBid("ACC", snapshot({ atLargeIds: ["duke"] }), new Map(teams.map((row) => [row.id, row]))), false);
  assert.equal(conferenceExpectedOneBid("SoCon", snapshot({ atLargeIds: ["duke"] }), new Map(teams.map((row) => [row.id, row]))), true);
});

test("field reason uses the current seed instead of Field", () => {
  const assignment: FieldAssignment = {
    field: [{ teamId: "duke", role: "at-large", sCurveIndex: 0, seed: 1, playIn: false }],
    atLargeIds: ["duke"],
    autoBidByConference: {},
    firstFourOut: [],
    nextFourOut: [],
    unrepresented: [],
    autoBidsReserved: 0,
    autoBidsTotal: 0,
  };
  assert.equal(fieldReasonLabel("duke", assignment, ["duke"]), "1-seed");
  assert.equal(
    fieldReasonLabel("wake", {
      ...assignment,
      field: [{ teamId: "wake", role: "at-large", sCurveIndex: 40, seed: 11, playIn: true }],
    }, ["wake"]),
    "11-seed PI",
  );
  assert.equal(fieldReasonLabel("missing", null), "Field");
});

test("last projection teams are included even if they are far from their conference leader", () => {
  const teams = [team("duke", "ACC"), team("wake", "ACC"), team("bubble", "A-10")];
  const map = new Map<string, CbbTeamMetrics>([
    ["duke", metrics("duke", 5)],
    ["wake", metrics("wake", 200)],
    ["bubble", metrics("bubble", 80)],
  ]);
  const rows = contentionCandidates(
    teams,
    map,
    snapshot({
      atLargeIds: ["duke"],
      firstFourOut: ["wake"],
      nextFourOut: ["bubble"],
    }),
  );
  assert.ok(rows.some((row) => row.teamId === "wake" && row.reasons.includes("first-four-out")));
  assert.ok(rows.some((row) => row.teamId === "bubble" && row.reasons.includes("next-four-out")));
  assert.ok(!rows.find((row) => row.teamId === "wake")?.reasons.includes("conference"));
});

test("null approved roster has no pending moves; seed is the current criteria", () => {
  const candidates = ["a", "b", "c"];
  assert.deepEqual(contentionMoves(candidates, null), []);
  assert.deepEqual(contentionRosterIds(candidates, null).sort(), ["a", "b", "c"]);
});

test("approved roster keeps pending drops until they are confirmed", () => {
  assert.deepEqual(contentionRosterIds(["keep", "add"], ["keep", "drop"]), ["keep", "drop"]);
});

test("conference lists include pending adds next to the approved roster", () => {
  assert.deepEqual(
    contentionListIds(["keep", "drop"], [
      { teamId: "add", kind: "add", reasons: [] },
      { teamId: "drop", kind: "drop", reasons: [] },
      { teamId: "keep", kind: "add", reasons: [] },
    ]),
    ["keep", "drop", "add"],
  );
});

test("new and eliminated teams become pending adds and drops", () => {
  const candidates = contentionCandidates(
    [
      team("keep", "ACC"),
      team("add", "ACC"),
      team("ivy-leader", "Ivy"),
      team("drop", "Ivy"),
    ],
    new Map([
      ["keep", metrics("keep", 8)],
      ["add", metrics("add", 20)],
      ["ivy-leader", metrics("ivy-leader", 5)],
      ["drop", metrics("drop", 200)],
    ]),
    snapshot({ atLargeIds: ["keep"], firstFourOut: ["add"] }),
  );
  const candidateIds = candidates.map((row) => row.teamId);
  const moves = withCandidateReasons(contentionMoves(candidateIds, ["keep", "drop"]), candidates);
  const adds = moves.filter((move) => move.kind === "add").map((move) => move.teamId);
  const drops = moves.filter((move) => move.kind === "drop").map((move) => move.teamId);
  assert.ok(adds.includes("add"));
  assert.deepEqual(drops, ["drop"]);
  assert.ok(moves.find((move) => move.teamId === "add")?.reasons.includes("first-four-out"));
});

test("approving an add or drop updates the roster", () => {
  const afterAdd = applyContentionMove(["keep"], { teamId: "new", kind: "add", reasons: [] });
  assert.deepEqual(afterAdd, ["keep", "new"]);
  const afterDrop = applyContentionMove(["keep", "old"], { teamId: "old", kind: "drop", reasons: [] });
  assert.deepEqual(afterDrop, ["keep"]);
  const afterAll = applyContentionMoves(["keep", "old"], [
    { teamId: "new", kind: "add", reasons: [] },
    { teamId: "old", kind: "drop", reasons: [] },
  ]);
  assert.deepEqual(afterAll, ["keep", "new"]);
});

test("roster groups by conference short name, then by six-rank average", () => {
  const teams = [
    team("wake", "Atlantic Coast Conference"),
    team("duke", "Atlantic Coast Conference"),
    team("kansas", "Big 12 Conference"),
    team("florida", "Southeastern Conference"),
  ];
  const teamsById = new Map(teams.map((row) => [row.id, row]));
  const groups = groupContentionByConference(
    [
      { teamId: "wake", average: 40 },
      { teamId: "florida", average: 4 },
      { teamId: "kansas", average: 8 },
      { teamId: "duke", average: 6 },
    ],
    teamsById,
  );
  assert.deepEqual(
    groups.map((group) => [group.label, group.rows.map((row) => row.teamId)]),
    [
      ["ACC", ["duke", "wake"]],
      ["Big 12", ["kansas"]],
      ["SEC", ["florida"]],
    ],
  );
});

test("conference leader is the lowest six-rank average", () => {
  const teams = [team("b", "Big Ten"), team("a", "Big Ten")];
  const map = new Map([
    ["b", metrics("b", 40)],
    ["a", metrics("a", 11)],
  ]);
  const leaders = conferenceLeaderAverages(teams, map);
  assert.equal(leaders.get("Big Ten")?.teamId, "a");
  assert.equal(leaders.get("Big Ten")?.average, 11);
});
