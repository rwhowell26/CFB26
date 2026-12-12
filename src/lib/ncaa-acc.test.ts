import assert from "node:assert/strict";
import { test } from "node:test";
import {
  NCAA_ACC_BOARD,
  NCAA_ACC_SPORTS,
  applyTitleOverride,
  schoolCountWithTitles,
  schoolTitleCount,
  sportsForView,
  titleCell,
  titleLeaders,
  toggleChampionNames,
  totalTitles,
} from "./ncaa-championships";
import { schoolByName } from "./ncaa-schools";

test("ACC board has 28 spreadsheet sports and 8 decades", () => {
  assert.equal(NCAA_ACC_SPORTS.length, 28);
  assert.equal(NCAA_ACC_SPORTS.at(-1)?.id, "Wrestling");
  assert.ok(NCAA_ACC_SPORTS.some((sport) => sport.id === "W Outdoor T&F"));
  assert.ok(NCAA_ACC_SPORTS.some((sport) => sport.id === "M Fencing"));
  assert.ok(NCAA_ACC_SPORTS.some((sport) => sport.id === "Field Hockey"));
  assert.equal(NCAA_ACC_BOARD.decades.length, 8);
  assert.equal(NCAA_ACC_BOARD.decades[0]?.label, "2020s");
  assert.equal(NCAA_ACC_BOARD.decades.at(-1)?.label, "1950s");
  assert.equal(NCAA_ACC_BOARD.years[0], "1949-50");
  assert.equal(NCAA_ACC_BOARD.years.at(-1), "2028-29");
  assert.equal(NCAA_ACC_BOARD.championOnly, true);
});

test("historical ACC titles stay; current and future slots stay empty for Reed", () => {
  const football = titleCell("Football", "2024-25", null, null, NCAA_ACC_BOARD);
  assert.equal(football.kind, "champions");
  if (football.kind === "champions") {
    assert.deepEqual(football.names, ["Clemson"]);
    assert.equal(football.schools[0]?.id, schoolByName("Clemson")?.id);
  }
  const split = titleCell("Volleyball", "2022-23", null, null, NCAA_ACC_BOARD);
  assert.equal(split.kind, "champions");
  if (split.kind === "champions") {
    assert.deepEqual(split.names, ["Louisville", "Pittsburgh"]);
    assert.equal(split.schools[0]?.id, schoolByName("Louisville")?.id);
  }
  const outdoor = titleCell("W Outdoor T&F", "2022-23", null, null, NCAA_ACC_BOARD);
  assert.equal(outdoor.kind, "champions");
  if (outdoor.kind === "champions") assert.deepEqual(outdoor.names, ["Duke"]);
  assert.equal(titleCell("Football", "2025-26", null, null, NCAA_ACC_BOARD).kind, "empty");
  assert.equal(titleCell("Football", "2026-27", null, null, NCAA_ACC_BOARD).kind, "empty");
  const basketball = titleCell("Basketball", "2026-27", null, null, NCAA_ACC_BOARD);
  assert.equal(basketball.kind, "upcoming");
});

test("North Carolina leads the ACC all-time count from the conference grid", () => {
  const leaders = titleLeaders(null, 8, null, null, NCAA_ACC_BOARD);
  assert.equal(leaders[0]?.name, "North Carolina");
  assert.equal(leaders[0]?.titles, 296);
  assert.equal(leaders[1]?.name, "Maryland");
  assert.equal(leaders[1]?.titles, 201);
  assert.equal(schoolTitleCount(schoolByName("North Carolina")?.id ?? "", null, null, NCAA_ACC_BOARD), 296);
  assert.equal(totalTitles(null, null, NCAA_ACC_BOARD), 1427);
  assert.equal(schoolCountWithTitles(null, null, NCAA_ACC_BOARD), 19);
});

test("Louisvlle spreadsheet typo counts as Louisville", () => {
  assert.equal(schoolByName("Louisvlle")?.id, schoolByName("Louisville")?.id);
});

test("every ACC championship sport appears on the board", () => {
  const every = sportsForView(NCAA_ACC_BOARD.years, "all", null, { board: NCAA_ACC_BOARD });
  assert.equal(every.length, NCAA_ACC_SPORTS.length);
  assert.deepEqual(
    every.map((sport) => sport.id),
    NCAA_ACC_SPORTS.map((sport) => sport.id),
  );
});

test("ACC champion overrides and co-champions update the cell", () => {
  const clemson = schoolByName("Clemson");
  const miami = schoolByName("Miami");
  assert.ok(clemson && miami);
  const added = applyTitleOverride({}, "Football", "2026-27", "Clemson", NCAA_ACC_BOARD);
  const cell = titleCell("Football", "2026-27", added, null, NCAA_ACC_BOARD);
  assert.equal(cell.kind, "champions");
  if (cell.kind === "champions") assert.deepEqual(cell.names, ["Clemson"]);
  const both = applyTitleOverride(added, "Football", "2026-27", toggleChampionNames(["Clemson"], "Miami"), NCAA_ACC_BOARD);
  const split = titleCell("Football", "2026-27", both, null, NCAA_ACC_BOARD);
  assert.equal(split.kind, "champions");
  if (split.kind === "champions") assert.deepEqual(split.names, ["Clemson", "Miami"]);
});

test("toggleChampionNames adds and removes co-champions", () => {
  assert.equal(toggleChampionNames([], "Clemson"), "Clemson");
  assert.equal(toggleChampionNames(["Clemson"], "Miami"), "Clemson/Miami");
  assert.equal(toggleChampionNames(["Clemson", "Miami"], "Clemson"), "Miami");
});
