import assert from "node:assert/strict";
import { test } from "node:test";
import {
  NCAA_ACC_BOARD,
  NCAA_ACC_SPORTS,
  applyTitleOverride,
  isAddingChampion,
  schoolCountWithTitles,
  schoolTitleCount,
  sportsForView,
  titleCell,
  titleLeaders,
  toggleChampionNames,
  totalTitles,
} from "./ncaa-championships";
import { NCAA_ACC_DATA } from "./ncaa-acc-data";
import { NCAA_ACC_NEXT_POSTSEASON } from "./ncaa-fields";
import { schoolByName } from "./ncaa-schools";

test("ACC board has 27 spreadsheet sports and 8 decades", () => {
  assert.equal(NCAA_ACC_SPORTS.length, 27);
  assert.equal(NCAA_ACC_SPORTS.at(-1)?.id, "Wrestling");
  assert.ok(NCAA_ACC_SPORTS.some((sport) => sport.id === "W Outdoor T&F"));
  assert.ok(NCAA_ACC_SPORTS.some((sport) => sport.id === "M Fencing"));
  assert.ok(!NCAA_ACC_SPORTS.some((sport) => sport.id === "W Fencing"));
  assert.ok(NCAA_ACC_SPORTS.some((sport) => sport.id === "Field Hockey"));
  assert.equal(NCAA_ACC_DATA.titles["W Fencing"], undefined);
  assert.equal(NCAA_ACC_DATA.upcoming["W Fencing"], undefined);
  assert.equal(NCAA_ACC_NEXT_POSTSEASON["W Fencing"], undefined);
  assert.ok(NCAA_ACC_DATA.titles["M Fencing"]);
  assert.ok(NCAA_ACC_NEXT_POSTSEASON["M Fencing"]);
  assert.equal(NCAA_ACC_BOARD.decades.length, 8);
  assert.equal(NCAA_ACC_BOARD.decades[0]?.label, "2020s");
  assert.equal(NCAA_ACC_BOARD.decades.at(-1)?.label, "1950s");
  assert.equal(NCAA_ACC_BOARD.years[0], "1949-50");
  assert.equal(NCAA_ACC_BOARD.years.at(-1), "2028-29");
  assert.equal(NCAA_ACC_BOARD.championOnly, true);
});

test("every ACC champion cell is empty so Reed can fill the board by hand", () => {
  for (const sport of NCAA_ACC_SPORTS) {
    for (const year of NCAA_ACC_BOARD.years) {
      const cell = titleCell(sport.id, year, null, null, NCAA_ACC_BOARD);
      assert.notEqual(cell.kind, "champions", `${sport.id} ${year}`);
    }
  }
  assert.equal(titleCell("Football", "2024-25", null, null, NCAA_ACC_BOARD).kind, "empty");
  assert.equal(titleCell("Football", "2025-26", null, null, NCAA_ACC_BOARD).kind, "empty");
  assert.equal(titleCell("Football", "2026-27", null, null, NCAA_ACC_BOARD).kind, "empty");
  const basketball = titleCell("Basketball", "2026-27", null, null, NCAA_ACC_BOARD);
  assert.equal(basketball.kind, "upcoming");
});

test("ACC all-time counts start at zero until Reed picks champions", () => {
  assert.deepEqual(titleLeaders(null, 8, null, null, NCAA_ACC_BOARD), []);
  assert.equal(schoolTitleCount(schoolByName("North Carolina")?.id ?? "", null, null, NCAA_ACC_BOARD), 0);
  assert.equal(totalTitles(null, null, NCAA_ACC_BOARD), 0);
  assert.equal(schoolCountWithTitles(null, null, NCAA_ACC_BOARD), 0);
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

test("adding a champion should close the picker; removing should not", () => {
  assert.equal(isAddingChampion([], "Clemson"), true);
  assert.equal(isAddingChampion(["Clemson"], "Miami"), true);
  assert.equal(isAddingChampion(["Clemson"], "Clemson"), false);
  assert.equal(isAddingChampion(["Clemson", "Miami"], "clemson"), false);
  assert.equal(isAddingChampion(["Clemson"], "  "), false);
});
