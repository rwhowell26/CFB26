import assert from "node:assert/strict";
import { test } from "node:test";
import {
  AFC_QUALIFYING,
  CAF_QUALIFYING,
  CONCACAF_QUALIFYING,
  EMPTY_QUALIFYING_STATE,
  cafPlayoffBracket,
  groupStandings,
  knockoutResult,
  overviewFill,
  playoffResult,
  playoffSides,
  type QualifyingState,
} from "./world-cup-qualifying";

function groupsNamed(qual: typeof AFC_QUALIFYING, roundId: string, size: number) {
  const round = qual.rounds.find((item) => item.id === roundId);
  assert.equal(round?.kind, "groups");
  if (round?.kind !== "groups") throw new Error("expected groups");
  assert.ok(round.groups.every((group) => group.size === size));
  return round.groups;
}

test("AFC page matches the Numbers sheet: R1 10 ties, R2 9x4, R3 3x6, R4 2x3, R5 play-off", () => {
  const r1 = AFC_QUALIFYING.rounds[0];
  assert.equal(r1?.kind, "knockout");
  if (r1?.kind !== "knockout") throw new Error("expected knockout");
  assert.equal(r1.ties.length, 10);
  assert.deepEqual(
    r1.ties.map((tie) => [tie.homeSeed, tie.awaySeed]),
    [
      [14, 35],
      [15, 34],
      [16, 33],
      [17, 32],
      [18, 31],
      [19, 30],
      [20, 29],
      [21, 28],
      [22, 27],
      [23, 26],
    ],
  );
  assert.equal(groupsNamed(AFC_QUALIFYING, "afc-r2", 4).length, 9);
  assert.equal(groupsNamed(AFC_QUALIFYING, "afc-r3", 6).length, 3);
  assert.equal(groupsNamed(AFC_QUALIFYING, "afc-r4", 3).length, 2);
  assert.equal(AFC_QUALIFYING.rounds.at(-1)?.kind, "playoff");
});

test("CONCACAF round 1 uses the 11 seeded ties from the Numbers sheet, teams blank", () => {
  const r1 = CONCACAF_QUALIFYING.rounds[0];
  assert.equal(r1?.kind, "knockout");
  if (r1?.kind !== "knockout") throw new Error("expected knockout");
  assert.equal(r1.ties.length, 11);
  assert.deepEqual(
    r1.ties.map((tie) => [tie.homeSeed, tie.awaySeed]),
    [
      [14, 35],
      [15, 34],
      [16, 33],
      [17, 32],
      [18, 31],
      [19, 30],
      [20, 29],
      [21, 28],
      [22, 27],
      [23, 26],
      [24, 25],
    ],
  );
  assert.ok(r1.ties.every((tie) => tie.homeId === null && tie.awayId === null));
  assert.equal(groupsNamed(CONCACAF_QUALIFYING, "concacaf-r2", 4).length, 6);
  assert.equal(groupsNamed(CONCACAF_QUALIFYING, "concacaf-r3", 4).length, 3);
});

test("group standings sort by points then goal difference", () => {
  const group = groupsNamed(AFC_QUALIFYING, "afc-r2", 4)[0]!;
  const state: QualifyingState = {
    ...EMPTY_QUALIFYING_STATE,
    groupTeams: { [group.id]: ["jp", "kr", "ir", "au"] },
    scores: {
      [`${group.id}-m1`]: { home: 2, away: 0 },
      [`${group.id}-m2`]: { home: 1, away: 1 },
    },
  };
  const table = groupStandings(group, state);
  assert.equal(table[0]?.nationId, "jp");
  assert.equal(table[0]?.points, 3);
  assert.equal(table[0]?.gd, 2);
  assert.equal(table[1]?.points, 1);
});

test("two-legged knockout uses aggregate, no away-goals extra", () => {
  const r1 = CONCACAF_QUALIFYING.rounds[0];
  if (r1?.kind !== "knockout") throw new Error("expected knockout");
  const tie = r1.ties[0]!;
  const sides = { home: "ni", away: "ai" };
  const state: QualifyingState = {
    ...EMPTY_QUALIFYING_STATE,
    tieTeams: { [tie.id]: sides },
    scores: {
      [`${tie.id}-g1`]: { home: 1, away: 0 },
      [`${tie.id}-g2`]: { home: 2, away: 1 },
    },
  };
  const result = knockoutResult(tie, state);
  assert.equal(result.aggHome, 2);
  assert.equal(result.aggAway, 2);
  assert.equal(result.winnerId, null);

  const won: QualifyingState = {
    ...state,
    tieTeams: { [tie.id]: sides },
    scores: {
      [`${tie.id}-g1`]: { home: 2, away: 0 },
      [`${tie.id}-g2`]: { home: 1, away: 0 },
    },
  };
  assert.equal(knockoutResult(tie, won).winnerId, "ni");
});

test("AFC overview fill is R3 top two plus R4 winners; play-off is R4 runners-up", () => {
  const r3 = groupsNamed(AFC_QUALIFYING, "afc-r3", 6);
  const r4 = groupsNamed(AFC_QUALIFYING, "afc-r4", 3);
  const state: QualifyingState = {
    ...EMPTY_QUALIFYING_STATE,
    groupTeams: {
      [r3[0]!.id]: ["jp", "kr", "ir", "au", "qa", "sa"],
      [r3[1]!.id]: ["iq", "uz", "ae", "jo", "om", "bh"],
      [r3[2]!.id]: ["cn", "kw", "sy", "ps", "lb", "vn"],
      [r4[0]!.id]: ["ir", "au", "qa"],
      [r4[1]!.id]: ["ae", "jo", "om"],
    },
  };
  const fill = overviewFill("afc", state);
  assert.deepEqual(fill.direct, ["jp", "kr", "iq", "uz", "cn", "kw", "ir", "ae"]);
  assert.deepEqual(playoffSides("afc", state), { homeId: "au", awayId: "jo" });
});

test("CONCACAF overview fill is R3 top two; play-off is the two best thirds", () => {
  const r3 = groupsNamed(CONCACAF_QUALIFYING, "concacaf-r3", 4);
  const state: QualifyingState = {
    ...EMPTY_QUALIFYING_STATE,
    groupTeams: {
      [r3[0]!.id]: ["mx", "us", "ca", "cr"],
      [r3[1]!.id]: ["pa", "jm", "hn", "sv"],
      [r3[2]!.id]: ["ht", "cw", "tt", "gt"],
    },
  };
  const fill = overviewFill("concacaf", state);
  assert.deepEqual(fill.direct, ["mx", "us", "pa", "jm", "ht", "cw"]);
  assert.deepEqual(playoffSides("concacaf", state), { homeId: "ca", awayId: "hn" });
});

test("CAF page is 9 groups of 6 (winners qualify) then a 4-team runners-up play-off", () => {
  const groups = groupsNamed(CAF_QUALIFYING, "caf-r1", 6);
  assert.equal(groups.length, 9);
  assert.ok(groups.every((group) => group.advance === 1 && group.playoffPlaces === 1));
  assert.deepEqual(
    groups.map((group) => group.letter),
    ["A", "B", "C", "D", "E", "F", "G", "H", "I"],
  );
  const playoff = CAF_QUALIFYING.rounds.at(-1);
  assert.equal(playoff?.kind, "playoff");
  assert.equal(playoff?.id, "caf-po");
});

test("CAF group winners take the World Cup spots; best four runners-up play off", () => {
  const groups = groupsNamed(CAF_QUALIFYING, "caf-r1", 6);
  const groupTeams: QualifyingState["groupTeams"] = {
    [groups[0]!.id]: ["eg", "sn", "ml", "bf", "gn", "sl"],
    [groups[1]!.id]: ["ng", "ci", "gh", "bj", "tg", "lr"],
    [groups[2]!.id]: ["za", "cm", "ao", "zm", "mw", "zw"],
    [groups[3]!.id]: ["dz", "tn", "ly", "mr", "td", "ne"],
    [groups[4]!.id]: ["cd", "ug", "ke", "tz", "rw", "bi"],
    [groups[5]!.id]: ["et", "sd", "so", "dj", "er", "ss"],
    [groups[6]!.id]: ["ga", "gq", "cg", "st", "cv", "gm"],
    [groups[7]!.id]: ["mz", "mg", "mu", "sc", "km", "ls"],
    [groups[8]!.id]: ["bw", "na", "sz", "gw", "cf", null],
  };
  const i = groups[8]!;
  const state: QualifyingState = {
    ...EMPTY_QUALIFYING_STATE,
    groupTeams,
    scores: {
      [`${i.id}-m4`]: { home: 3, away: 0 },
      [`${i.id}-m5`]: { home: 1, away: 0 },
    },
  };

  const fill = overviewFill("caf", state);
  assert.deepEqual(fill.direct, ["eg", "ng", "za", "dz", "cd", "et", "ga", "mz", "bw"]);

  const bracket = cafPlayoffBracket(state);
  assert.deepEqual(
    bracket.runnersUp.slice(0, 4).map((row) => row.nationId),
    ["na", "sn", "ci", "cm"],
  );
  assert.equal(bracket.sf1.homeId, "na");
  assert.equal(bracket.sf1.awayId, "cm");
  assert.equal(bracket.sf2.homeId, "sn");
  assert.equal(bracket.sf2.awayId, "ci");

  const decided: QualifyingState = {
    ...state,
    scores: {
      ...state.scores,
      "caf-po-sf1-g1": { home: 1, away: 0 },
      "caf-po-sf1-g2": { home: 0, away: 1 },
      "caf-po-sf2-g1": { home: 2, away: 0 },
      "caf-po-sf2-g2": { home: 0, away: 0 },
      "caf-po-final-g1": { home: 1, away: 0 },
      "caf-po-final-g2": { home: 0, away: 0 },
    },
  };
  assert.equal(playoffResult("caf", decided).winnerId, "na");
  assert.equal(overviewFill("caf", decided).playoff, "na");
});
