import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ALL_BOWL_GAMES,
  BOWL_GAMES,
  PLAYOFF_GAMES,
  affiliationSlotCounts,
  assignBowlPick,
  bowlEligible,
  bowlHasAffiliation,
  bowlPickerTeams,
  bowlTieInFilters,
  bowlsForTieIn,
  bowlsMatchingQuery,
  clearAllBowlBoard,
  clearAllBowlPicks,
  clearBowlPick,
  flaggedSlotCount,
  filledSlotCount,
  formatBowlWhen,
  isPac12Legacy,
  matchLastYearTeam,
  placeBowlPick,
  removeBowlPick,
  sanitizeBowlFlags,
  sanitizeBowlPicks,
  slotFlags,
  slotHasAffiliation,
  slotTieInLabel,
  teamBowlAffiliation,
  teamMatchesAffiliation,
  teamMatchesSlot,
  toggleBowlCorrect,
  toggleBowlLock,
} from "./bowls.ts";
import type { Team } from "./types.ts";

function team(
  id: string,
  conference: string,
  extras: Partial<Team> = {},
): Team {
  return {
    id,
    name: extras.name ?? id,
    shortName: extras.shortName ?? extras.name ?? id,
    abbreviation: extras.abbreviation ?? id,
    conference,
    logo: null,
    color: null,
    alternateColor: null,
  };
}

const ACC = "Atlantic Coast Conference";
const B1G = "Big Ten Conference";
const B12 = "Big 12 Conference";
const SEC = "Southeastern Conference";
const MAC = "Mid-American Conference";
const P12 = "Pac-12 Conference";
const IND = "FBS Independents";

test("catalog has 36 non-CFP bowls and omits CFP and Celebration", () => {
  assert.equal(BOWL_GAMES.length, 36);
  const blob = BOWL_GAMES.map((game) => game.name).join(" ").toLowerCase();
  assert.equal(/fiesta|peach|rose|cotton|orange|sugar|celebration|playoff/.test(blob), false);
  assert.ok(BOWL_GAMES.some((game) => game.id === "frisco-classic" && game.predecessor === "Xbox Bowl"));
  assert.ok(BOWL_GAMES.some((game) => game.id === "cactus" && game.predecessor === "Rate Bowl"));
  const blank = ["san-juan", "puerto-rico", "poinsettia"];
  for (const id of blank) {
    const game = BOWL_GAMES.find((item) => item.id === id);
    assert.ok(game);
    assert.equal(game.slots[0].lastYear, undefined);
    assert.equal(game.slots[1].lastYear, undefined);
  }
});

test("playoff catalog is 11 CFP games above the conference field", () => {
  assert.equal(PLAYOFF_GAMES.length, 11);
  assert.equal(ALL_BOWL_GAMES.length, 47);
  assert.equal(ALL_BOWL_GAMES[0].id, PLAYOFF_GAMES[0].id);
  const ids = PLAYOFF_GAMES.map((game) => game.id);
  assert.deepEqual(
    ids,
    [
      "cfp-fr-8-9",
      "cfp-fr-7-10",
      "cfp-fr-6-11",
      "cfp-fr-5-12",
      "fiesta",
      "cotton",
      "peach",
      "rose",
      "orange",
      "sugar",
      "cfp-championship",
    ],
  );
  const blob = PLAYOFF_GAMES.map((game) => game.name).join(" ").toLowerCase();
  assert.equal(/celebration/.test(blob), false);
  const first = PLAYOFF_GAMES.find((game) => game.id === "cfp-fr-5-12")!;
  assert.equal(slotTieInLabel(first.slots[0]), "No. 5");
  assert.equal(slotTieInLabel(first.slots[1]), "No. 12");
  const fiesta = PLAYOFF_GAMES.find((game) => game.id === "fiesta")!;
  assert.equal(slotTieInLabel(fiesta.slots[0]), "CFP");
  assert.equal(formatBowlWhen(fiesta), "Wed, Dec 30 · 7:30 PM ET · TNT");
  const cotton = PLAYOFF_GAMES.find((game) => game.id === "cotton")!;
  assert.equal(formatBowlWhen(cotton), "Fri, Jan 1 · TBD");
  assert.ok(bowlsMatchingQuery(PLAYOFF_GAMES, "playoff").length >= 11);
  assert.ok(bowlsMatchingQuery(PLAYOFF_GAMES, "fiesta").some((game) => game.id === "fiesta"));
  assert.equal(bowlTieInFilters().includes("cfp"), false);
});

test("six wins is bowl eligible, including CFP-level records", () => {
  assert.equal(bowlEligible({ wins: 6, losses: 6 }), true);
  assert.equal(bowlEligible({ wins: 12, losses: 0 }), true);
  assert.equal(bowlEligible({ wins: 5, losses: 7 }), false);
});

test("Pac-12 Legacy schools fill legacy slots, not their current conference bowls", () => {
  const oregon = team("2483", B1G, { name: "Oregon Ducks", shortName: "Oregon", abbreviation: "ORE" });
  const usc = team("30", B1G, { name: "USC Trojans", shortName: "USC", abbreviation: "USC" });
  const arizona = team("12", B12, { name: "Arizona Wildcats", shortName: "Arizona", abbreviation: "ARIZ" });
  const stanford = team("24", ACC, { name: "Stanford Cardinal", shortName: "Stanford", abbreviation: "STAN" });
  const ohioState = team("194", B1G, { name: "Ohio State", shortName: "Ohio State", abbreviation: "OSU" });
  const boise = team("68", P12, { name: "Boise State", shortName: "Boise St", abbreviation: "BOIS" });

  for (const legacy of [oregon, usc, arizona, stanford]) {
    assert.equal(isPac12Legacy(legacy), true);
    assert.equal(teamBowlAffiliation(legacy), "pac12-legacy");
    assert.equal(teamMatchesAffiliation(legacy, "pac12-legacy"), true);
    assert.equal(teamMatchesAffiliation(legacy, "bigten"), false);
    assert.equal(teamMatchesAffiliation(legacy, "big12"), false);
    assert.equal(teamMatchesAffiliation(legacy, "acc"), false);
  }
  assert.equal(teamMatchesAffiliation(ohioState, "bigten"), true);
  assert.equal(teamMatchesAffiliation(ohioState, "pac12-legacy"), false);
  assert.equal(teamBowlAffiliation(boise), "pac12");
  assert.equal(teamMatchesAffiliation(boise, "pac12-legacy"), false);
  assert.equal(teamMatchesAffiliation(boise, "g6"), true);
});

test("Notre Dame can fill ACC slots; UConn cannot", () => {
  const nd = team("87", IND, { name: "Notre Dame Fighting Irish", shortName: "Notre Dame", abbreviation: "ND" });
  const uconn = team("41", IND, { name: "UConn Huskies", shortName: "UConn", abbreviation: "CONN" });
  assert.equal(teamMatchesAffiliation(nd, "acc"), true);
  assert.equal(teamMatchesAffiliation(uconn, "acc"), false);
  assert.equal(teamMatchesAffiliation(uconn, "independent"), true);
});

test("assigning a team moves it off any previous bowl", () => {
  let picks = assignBowlPick({}, "salute", 0, "WMU");
  picks = assignBowlPick(picks, "potato", 0, "WMU");
  assert.equal(picks.salute?.[0] ?? null, null);
  assert.equal(picks.potato?.[0], "WMU");
  picks = clearBowlPick(picks, "potato", 0);
  assert.equal(picks.potato?.[0], null);
  assert.equal(filledSlotCount(picks), 0);
});

test("picker defaults to the slot tie-in and can show every 6-win team", () => {
  const salute = BOWL_GAMES.find((game) => game.id === "salute")!;
  const teams = [
    team("2711", MAC, { name: "Western Michigan", shortName: "W Michigan", abbreviation: "WMU" }),
    team("194", B1G, { name: "Ohio State", shortName: "Ohio State", abbreviation: "OSU" }),
    team("99", SEC, { name: "LSU", shortName: "LSU", abbreviation: "LSU" }),
    team("2653", "Sun Belt - West", { name: "Troy", shortName: "Troy", abbreviation: "TROY" }),
  ];
  const records = new Map([
    ["2711", { wins: 8, losses: 4 }],
    ["194", { wins: 11, losses: 1 }],
    ["99", { wins: 5, losses: 7 }],
    ["2653", { wins: 9, losses: 3 }],
  ]);
  const tieIn = bowlPickerTeams(teams, records, {}, salute, 0, false);
  assert.deepEqual(tieIn.map((row) => row.team.id), ["2711"]);
  const all = bowlPickerTeams(teams, records, {}, salute, 0, true);
  assert.deepEqual(all.map((row) => row.team.id), ["194", "2653", "2711"]);
  const occupied = assignBowlPick({}, "salute", 1, "2711");
  const withoutSelf = bowlPickerTeams(teams, records, occupied, salute, 0, true);
  assert.equal(withoutSelf.some((row) => row.team.id === "2711"), false);
});

test("last-year occupants match current roster logos by abbreviation", () => {
  const cactus = BOWL_GAMES.find((game) => game.id === "cactus")!;
  const teams = [
    team("135", B1G, { name: "Minnesota Golden Gophers", shortName: "Minnesota", abbreviation: "MINN" }),
    team("167", "Mountain West Conference", { name: "New Mexico Lobos", shortName: "New Mexico", abbreviation: "UNM" }),
    team("130", B1G, { name: "Michigan Wolverines", shortName: "Michigan", abbreviation: "MICH" }),
  ];
  assert.equal(matchLastYearTeam(cactus.slots[1].lastYear!, teams)?.id, "135");
  assert.equal(matchLastYearTeam(cactus.slots[0].lastYear!, teams)?.id, "167");
  const citrus = BOWL_GAMES.find((game) => game.id === "citrus")!;
  assert.equal(matchLastYearTeam(citrus.slots[0].lastYear!, teams)?.id, "130");
});

test("sanitizeBowlPicks drops unknown bowls and duplicate teams", () => {
  const cleaned = sanitizeBowlPicks({
    salute: ["WMU", "WMU"],
    "not-a-bowl": ["X", "Y"],
    potato: ["WMU", "USU"],
    fiesta: ["IU", "MIA"],
  });
  assert.equal(cleaned["not-a-bowl"], undefined);
  assert.equal(cleaned.salute?.[0], "WMU");
  assert.equal(cleaned.salute?.[1], null);
  assert.equal(cleaned.potato?.[0], null);
  assert.equal(cleaned.potato?.[1], "USU");
  assert.deepEqual(cleaned.fiesta, ["IU", "MIA"]);
});

test("a team can occupy only one playoff or conference slot", () => {
  let picks = assignBowlPick({}, "salute", 0, "IU");
  picks = assignBowlPick(picks, "fiesta", 0, "IU");
  assert.equal(picks.salute?.[0] ?? null, null);
  assert.equal(picks.fiesta?.[0], "IU");
  assert.equal(filledSlotCount(picks), 0);
  assert.equal(filledSlotCount(picks, PLAYOFF_GAMES), 1);
  assert.equal(teamMatchesAffiliation(team("194", B1G), "cfp"), true);
});

test("search matches bowl names, cities, and tie-ins", () => {
  const hits = bowlsMatchingQuery(BOWL_GAMES, "montgomery");
  assert.equal(hits.length, 1);
  assert.equal(hits[0].id, "salute");
  assert.ok(bowlsMatchingQuery(BOWL_GAMES, "pac-12 legacy").some((game) => game.id === "alamo"));
});

test("conference filter lists bowls with that tie-in and tracks slot progress", () => {
  const filters = bowlTieInFilters();
  assert.ok(filters.includes("mac"));
  assert.equal(filters.includes("independent"), false);
  const mac = bowlsForTieIn(BOWL_GAMES, "mac");
  assert.ok(mac.some((game) => game.id === "salute"));
  assert.ok(mac.some((game) => game.id === "boca"));
  assert.equal(mac.some((game) => game.id === "citrus"), false);
  const salute = BOWL_GAMES.find((game) => game.id === "salute")!;
  assert.equal(slotHasAffiliation(salute.slots[0], "mac"), true);
  assert.equal(slotHasAffiliation(salute.slots[1], "mac"), false);
  assert.equal(bowlHasAffiliation(salute, "sunbelt"), true);
  const empty = affiliationSlotCounts({}, "mac");
  assert.ok(empty.total >= 2);
  assert.equal(empty.filled, 0);
  const picked = affiliationSlotCounts(assignBowlPick({}, "salute", 0, "WMU"), "mac");
  assert.equal(picked.filled, 1);
  assert.equal(picked.total, empty.total);
});

test("clear all drops every bowl pick", () => {
  let picks = assignBowlPick({}, "salute", 0, "WMU");
  picks = assignBowlPick(picks, "salute", 1, "TROY");
  assert.ok(filledSlotCount(picks) > 0);
  assert.equal(filledSlotCount(clearAllBowlPicks()), 0);
});

test("kickoff line uses Eastern time from the official slate", () => {
  const salute = BOWL_GAMES.find((game) => game.id === "salute")!;
  assert.equal(formatBowlWhen(salute), "Tue, Dec 15 · 5:30 PM ET · ESPN");
});

test("Sun Belt slot matching uses East/West ESPN names", () => {
  const troy = team("2653", "Sun Belt - West", { name: "Troy", shortName: "Troy", abbreviation: "TROY" });
  const salute = BOWL_GAMES.find((game) => game.id === "salute")!;
  assert.equal(teamMatchesSlot(troy, salute.slots[1]), true);
  assert.equal(teamMatchesAffiliation(troy, "sunbelt"), true);
});

test("lock and correct are independent marks on a filled slot", () => {
  const picks = assignBowlPick({}, "salute", 0, "WMU");
  assert.equal(slotFlags({}, "salute", 0).locked, undefined);
  let flags = toggleBowlLock(picks, {}, "salute", 0);
  assert.equal(slotFlags(flags, "salute", 0).locked, true);
  assert.equal(slotFlags(flags, "salute", 0).correct, undefined);
  flags = toggleBowlCorrect(picks, flags, "salute", 0);
  assert.equal(slotFlags(flags, "salute", 0).locked, true);
  assert.equal(slotFlags(flags, "salute", 0).correct, true);
  flags = toggleBowlLock(picks, flags, "salute", 0);
  assert.equal(slotFlags(flags, "salute", 0).locked, undefined);
  assert.equal(slotFlags(flags, "salute", 0).correct, true);
  assert.equal(flaggedSlotCount(flags, "locked"), 0);
  assert.equal(flaggedSlotCount(flags, "correct"), 1);
});

test("empty slots cannot be locked or marked correct", () => {
  const flags = toggleBowlLock({}, toggleBowlCorrect({}, {}, "salute", 1), "salute", 1);
  assert.deepEqual(flags, {});
});

test("a locked team stays in its bowl until unlocked", () => {
  const picks = assignBowlPick({}, "salute", 0, "WMU");
  const flags = toggleBowlLock(picks, {}, "salute", 0);
  const blockedMove = placeBowlPick(picks, flags, "potato", 0, "WMU");
  assert.equal(blockedMove.picks.salute?.[0], "WMU");
  assert.equal(blockedMove.picks.potato?.[0] ?? null, null);
  const blockedReplace = placeBowlPick(picks, flags, "salute", 0, "OHIO");
  assert.equal(blockedReplace.picks.salute?.[0], "WMU");
  const blockedClear = removeBowlPick(picks, flags, "salute", 0);
  assert.equal(blockedClear.picks.salute?.[0], "WMU");
  const unlocked = toggleBowlLock(picks, flags, "salute", 0);
  const moved = placeBowlPick(picks, unlocked, "potato", 0, "WMU");
  assert.equal(moved.picks.salute?.[0] ?? null, null);
  assert.equal(moved.picks.potato?.[0], "WMU");
  assert.deepEqual(moved.flags, {});
});

test("replacing a pick drops lock and correct on that slot", () => {
  const picks = assignBowlPick({}, "salute", 0, "WMU");
  let flags = toggleBowlLock(picks, {}, "salute", 0);
  flags = toggleBowlCorrect(picks, flags, "salute", 0);
  flags = toggleBowlLock(picks, flags, "salute", 0);
  const next = placeBowlPick(picks, flags, "salute", 0, "OHIO");
  assert.equal(next.picks.salute?.[0], "OHIO");
  assert.deepEqual(next.flags, {});
});

test("sanitizeBowlFlags drops unknown bowls and empty slots", () => {
  const picks = assignBowlPick({}, "salute", 0, "WMU");
  const cleaned = sanitizeBowlFlags(
    {
      salute: [{ locked: true, correct: true }, { locked: true }],
      "not-a-bowl": [{ locked: true }, {}],
      potato: [{ locked: true }, { correct: true }],
      fiesta: [null, { locked: true, correct: false }],
    },
    picks,
  );
  assert.deepEqual(cleaned.salute, [{ locked: true, correct: true }, {}]);
  assert.equal(cleaned["not-a-bowl"], undefined);
  assert.equal(cleaned.potato, undefined);
  assert.equal(cleaned.fiesta, undefined);
});

test("clear all drops picks and lock/correct marks", () => {
  const picks = assignBowlPick({}, "salute", 0, "WMU");
  const flags = toggleBowlCorrect(picks, toggleBowlLock(picks, {}, "salute", 0), "salute", 0);
  const cleared = clearAllBowlBoard();
  assert.equal(filledSlotCount(cleared.picks), 0);
  assert.deepEqual(cleared.flags, {});
  assert.equal(flaggedSlotCount(flags, "locked"), 1);
});

test("picker rows mark teams locked in another bowl", () => {
  const salute = BOWL_GAMES.find((game) => game.id === "salute")!;
  const potato = BOWL_GAMES.find((game) => game.id === "potato")!;
  const teams = [
    team("2711", MAC, { name: "Western Michigan", shortName: "W Michigan", abbreviation: "WMU" }),
  ];
  const records = new Map([["2711", { wins: 8, losses: 4 }]]);
  const picks = assignBowlPick({}, "salute", 0, "2711");
  const flags = toggleBowlLock(picks, {}, "salute", 0);
  const locked = bowlPickerTeams(teams, records, picks, potato, 0, true, "", flags);
  assert.equal(locked[0]?.locked, true);
  assert.equal(locked[0]?.assignedBowlId, "salute");
  const open = bowlPickerTeams(teams, records, picks, potato, 0, true);
  assert.equal(open[0]?.locked, false);
});
