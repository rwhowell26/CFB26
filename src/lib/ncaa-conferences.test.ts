import assert from "node:assert/strict";
import { test } from "node:test";
import {
  NCAA_ACC_BOARD,
  NCAA_ACC_SPORTS,
  NCAA_BIG12_BOARD,
  NCAA_BIG12_SPORTS,
  NCAA_BIGTEN_BOARD,
  NCAA_BIGTEN_SPORTS,
  NCAA_EGGBOWL_BOARD,
  NCAA_EGGBOWL_SPORTS,
  NCAA_NATIONAL_BOARD,
  NCAA_PAGES,
  NCAA_RIVALRIES,
  NCAA_SEC_BOARD,
  NCAA_SEC_SPORTS,
  NCAA_SPORTS,
  sanitizeTitleOverrides,
  schoolTitleCount,
  sportsForView,
  titleCell,
  titleLeaders,
  totalTitles,
} from "./ncaa-championships";
import { addFieldTeam } from "./ncaa-fields";
import { conferencePickerPool } from "./ncaa-conference-members";
import { schoolByName } from "./ncaa-schools";

test("NCAA inner tabs keep Big 3 as a stub and build ACC with the other conference boards", () => {
  assert.deepEqual(
    NCAA_PAGES.map((item) => item.id),
    ["national", "big3", "acc", "sec", "big12", "bigten", "rivalries"],
  );
  assert.equal(NCAA_PAGES.some((item) => item.id === "eggbowl"), false);
  assert.equal(NCAA_RIVALRIES[0]?.id, "eggbowl");
  assert.equal(NCAA_RIVALRIES[0]?.label, "Egg Bowl");
  assert.equal(NCAA_RIVALRIES[0]?.board.id, "eggbowl");
  assert.equal(NCAA_ACC_BOARD.championOnly, true);
  assert.equal(NCAA_SEC_BOARD.championOnly, true);
  assert.equal(NCAA_BIG12_BOARD.championOnly, true);
  assert.equal(NCAA_BIGTEN_BOARD.championOnly, true);
  assert.equal(NCAA_NATIONAL_BOARD.championOnly, false);
  assert.equal(NCAA_EGGBOWL_BOARD.championOnly, false);
});

test("National titles stay filled; SEC conference cells start empty", () => {
  assert.equal(titleLeaders(null, 1)[0]?.name, "Stanford");
  assert.equal(titleLeaders(null, 1)[0]?.titles, 141);
  const football = titleCell("Football", "2025-26");
  assert.equal(football.kind, "champions");
  if (football.kind === "champions") assert.deepEqual(football.names, ["Indiana"]);
  assert.deepEqual(titleLeaders(null, 1, null, null, NCAA_SEC_BOARD), []);
  assert.equal(titleCell("Football", "2025-26", null, null, NCAA_SEC_BOARD).kind, "empty");
});

test("Big 12 board keeps conference sports with empty champion cells", () => {
  assert.equal(NCAA_BIG12_SPORTS.length, 25);
  // Spring 1996 softball (academic 1995-96) is the first Big 12 championship.
  assert.equal(NCAA_BIG12_BOARD.years[0], "1995-96");
  assert.ok(NCAA_BIG12_BOARD.years.includes("1995-96"));
  assert.ok(NCAA_BIG12_SPORTS.some((sport) => sport.id === "Softball"));
  assert.equal(titleCell("Softball", "1995-96", null, null, NCAA_BIG12_BOARD).kind, "empty");
  assert.equal(NCAA_BIG12_BOARD.years.at(-1), "2028-29");
  for (const sport of NCAA_BIG12_SPORTS) {
    for (const year of NCAA_BIG12_BOARD.years) {
      const cell = titleCell(sport.id, year, null, null, NCAA_BIG12_BOARD);
      assert.notEqual(cell.kind, "champions", `${sport.id} ${year}`);
    }
  }
  assert.equal(titleCell("Football", "2025-26", null, null, NCAA_BIG12_BOARD).kind, "empty");
  assert.equal(titleCell("Football", "2026-27", null, null, NCAA_BIG12_BOARD).kind, "empty");
  assert.equal(titleCell("Basketball", "2025-26", null, null, NCAA_BIG12_BOARD).kind, "empty");
  assert.equal(totalTitles(null, null, NCAA_BIG12_BOARD), 0);
  assert.deepEqual(titleLeaders(null, 8, null, null, NCAA_BIG12_BOARD), []);
});

test("Big Ten board keeps conference sports with empty champion cells", () => {
  assert.equal(NCAA_BIGTEN_SPORTS.length, 28);
  assert.ok(NCAA_BIGTEN_SPORTS.some((sport) => sport.id === "Wrestling"));
  assert.ok(NCAA_BIGTEN_SPORTS.some((sport) => sport.id === "Volleyball"));
  assert.ok(NCAA_BIGTEN_SPORTS.some((sport) => sport.id === "M Hockey"));
  assert.ok(NCAA_BIGTEN_SPORTS.some((sport) => sport.id === "Field Hockey"));
  assert.equal(NCAA_BIGTEN_BOARD.copy.era, "1895 to now");
  assert.equal(NCAA_BIGTEN_BOARD.years[0], "1895-96");
  assert.ok(NCAA_BIGTEN_BOARD.years.includes("1895-96"));
  assert.ok(NCAA_BIGTEN_BOARD.years.includes("1896-97"));
  assert.equal(NCAA_BIGTEN_BOARD.years.at(-1), "2028-29");
  assert.equal(titleCell("Football", "1895-96", null, null, NCAA_BIGTEN_BOARD).kind, "empty");
  for (const sport of NCAA_BIGTEN_SPORTS) {
    for (const year of NCAA_BIGTEN_BOARD.years) {
      const cell = titleCell(sport.id, year, null, null, NCAA_BIGTEN_BOARD);
      assert.notEqual(cell.kind, "champions", `${sport.id} ${year}`);
    }
  }
  assert.equal(titleCell("Football", "2025-26", null, null, NCAA_BIGTEN_BOARD).kind, "empty");
  assert.equal(titleCell("Football", "2024-25", null, null, NCAA_BIGTEN_BOARD).kind, "empty");
  assert.equal(titleCell("Basketball", "2025-26", null, null, NCAA_BIGTEN_BOARD).kind, "empty");
  assert.equal(titleCell("Football", "2026-27", null, null, NCAA_BIGTEN_BOARD).kind, "empty");
  assert.equal(totalTitles(null, null, NCAA_BIGTEN_BOARD), 0);
});

test("Egg Bowl is the first rivalry and maps Split/Tie to both schools", () => {
  assert.equal(NCAA_EGGBOWL_SPORTS.at(-1)?.id, "Overall");
  assert.equal(NCAA_EGGBOWL_BOARD.years[0], "1889-90");
  const football = titleCell("Football", "2025-26", null, null, NCAA_EGGBOWL_BOARD);
  assert.equal(football.kind, "champions");
  if (football.kind === "champions") {
    assert.deepEqual(football.names, ["Ole Miss"]);
    assert.equal(football.schools[0]?.id, schoolByName("Ole Miss")?.id);
  }
  const current = titleCell("Football", "2026-27", null, null, NCAA_EGGBOWL_BOARD);
  assert.equal(current.kind, "champions");
  if (current.kind === "champions") assert.deepEqual(current.names, ["Ole Miss"]);
  const split = titleCell("Basketball", "2025-26", null, null, NCAA_EGGBOWL_BOARD);
  assert.equal(split.kind, "champions");
  if (split.kind === "champions") {
    assert.deepEqual(split.names, ["Ole Miss", "Mississippi State"]);
  }
  const leaders = titleLeaders(null, 2, null, null, NCAA_EGGBOWL_BOARD);
  assert.equal(leaders.length, 2);
  assert.ok(leaders.some((row) => row.name === "Ole Miss"));
  assert.ok(leaders.some((row) => row.name === "Mississippi State"));
  const oleMiss = schoolByName("Ole Miss");
  const missSt = schoolByName("Mississippi State");
  assert.ok(oleMiss && missSt);
  assert.ok(schoolTitleCount(oleMiss.id, null, null, NCAA_EGGBOWL_BOARD) > 300);
  assert.ok(schoolTitleCount(missSt.id, null, null, NCAA_EGGBOWL_BOARD) > 250);
});

test("sanitize keeps Big 12, Big Ten, and rivalry sport overrides", () => {
  const next = sanitizeTitleOverrides({
    Wrestling: { "2026-27": "Oklahoma State" },
    "Big 3": { "2026-27": "Ole Miss" },
    Overall: { "2026-27": "Mississippi State" },
    "M Soccer": { "2026-27": "Indiana" },
    Nope: { "2026-27": "Duke" },
  });
  assert.equal(next.Wrestling?.["2026-27"], "Oklahoma State");
  assert.equal(next["Big 3"]?.["2026-27"], "Ole Miss");
  assert.equal(next.Overall?.["2026-27"], "Mississippi State");
  assert.equal(next["M Soccer"]?.["2026-27"], "Indiana");
  assert.equal(next.Nope, undefined);
});

test("conference boards do not share National's Stanford 141 count", () => {
  assert.notEqual(totalTitles(null, null, NCAA_NATIONAL_BOARD), totalTitles(null, null, NCAA_BIG12_BOARD));
  assert.notEqual(totalTitles(null, null, NCAA_NATIONAL_BOARD), totalTitles(null, null, NCAA_BIGTEN_BOARD));
  assert.notEqual(totalTitles(null, null, NCAA_SEC_BOARD), totalTitles(null, null, NCAA_EGGBOWL_BOARD));
  assert.notEqual(totalTitles(null, null, NCAA_ACC_BOARD), totalTitles(null, null, NCAA_NATIONAL_BOARD));
});

test("each conference keeps its own championship sport list", () => {
  assert.equal(NCAA_SPORTS.length, 40);
  assert.equal(NCAA_ACC_SPORTS.length, 27);
  assert.equal(NCAA_SEC_SPORTS.length, 21);
  assert.equal(NCAA_BIG12_SPORTS.length, 25);
  assert.equal(NCAA_BIGTEN_SPORTS.length, 28);
  assert.ok(NCAA_ACC_SPORTS.some((sport) => sport.id === "M Fencing"));
  assert.ok(!NCAA_ACC_SPORTS.some((sport) => sport.id === "W Fencing"));
  assert.ok(NCAA_SPORTS.some((sport) => sport.id === "W Fencing"));
  assert.ok(NCAA_ACC_SPORTS.some((sport) => sport.id === "Field Hockey"));
  assert.ok(!NCAA_SEC_SPORTS.some((sport) => sport.id === "M Fencing"));
  assert.ok(NCAA_SEC_SPORTS.some((sport) => sport.id === "Equestrian"));
  assert.ok(!NCAA_ACC_SPORTS.some((sport) => sport.id === "Equestrian"));
  assert.ok(NCAA_BIG12_SPORTS.some((sport) => sport.id === "Beach Volleyball"));
  assert.ok(!NCAA_ACC_SPORTS.some((sport) => sport.id === "Beach Volleyball"));
  assert.ok(!NCAA_SPORTS.some((sport) => sport.id === "Equestrian"));
  const accView = sportsForView(NCAA_ACC_BOARD.years, "all", null, { board: NCAA_ACC_BOARD });
  assert.equal(accView.length, NCAA_ACC_SPORTS.length);
  const b10View = sportsForView(NCAA_BIGTEN_BOARD.years, "all", null, { board: NCAA_BIGTEN_BOARD });
  assert.equal(b10View.length, NCAA_BIGTEN_SPORTS.length);
});

test("conference champion pickers use ever-member pools; National does not", () => {
  assert.ok(conferencePickerPool("acc"));
  assert.ok(conferencePickerPool("sec"));
  assert.ok(conferencePickerPool("big12"));
  assert.ok(conferencePickerPool("bigten"));
  assert.equal(conferencePickerPool("national"), undefined);
  assert.equal(conferencePickerPool("eggbowl"), undefined);
});

test("conference boards ignore in-contention fields and leave current-year football empty", () => {
  const fields = addFieldTeam({}, "Football", "2026-27", "Clemson");
  const acc = titleCell("Football", "2026-27", null, fields, NCAA_ACC_BOARD);
  assert.equal(acc.kind, "empty");
  const sec = titleCell("Football", "2026-27", null, fields, NCAA_SEC_BOARD);
  assert.equal(sec.kind, "empty");
  const national = titleCell("Football", "2026-27", null, fields);
  assert.equal(national.kind, "field");
  if (national.kind === "field") assert.deepEqual(national.names, ["Clemson"]);
});
