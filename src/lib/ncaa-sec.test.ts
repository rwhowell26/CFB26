import assert from "node:assert/strict";
import { test } from "node:test";
import {
  NCAA_SEC_BOARD,
  NCAA_SEC_SPORTS,
  applyTitleOverride,
  currentAcademicYear,
  decadeById,
  latestChampions,
  schoolCountWithTitles,
  schoolTitleCount,
  schoolTitlesBySport,
  sportHasDataInDecade,
  sportsForView,
  titleCell,
  titleLeaders,
  totalTitles,
} from "./ncaa-championships";
import { NCAA_SEC_NEXT_POSTSEASON, addFieldTeam, nextPostseasonDate } from "./ncaa-fields";
import { schoolByName } from "./ncaa-schools";

test("SEC board has 21 sports and 10 decades from the spreadsheet", () => {
  assert.equal(NCAA_SEC_SPORTS.length, 21);
  assert.equal(NCAA_SEC_SPORTS.at(-1)?.id, "Equestrian");
  assert.equal(NCAA_SEC_BOARD.decades.length, 10);
  assert.equal(NCAA_SEC_BOARD.decades[0]?.label, "2020s");
  assert.equal(NCAA_SEC_BOARD.decades.at(-1)?.label, "1930s");
  assert.equal(NCAA_SEC_BOARD.years[0], "1929-30");
  assert.equal(NCAA_SEC_BOARD.years.at(-1), "2028-29");
  assert.equal(NCAA_SEC_BOARD.years.includes("2009-10"), true);
  assert.equal(NCAA_SEC_BOARD.years.includes("2009-2010"), false);
});

test("every SEC champion cell is empty so Reed can fill the board by hand", () => {
  for (const sport of NCAA_SEC_SPORTS) {
    for (const year of NCAA_SEC_BOARD.years) {
      const cell = titleCell(sport.id, year, null, null, NCAA_SEC_BOARD);
      assert.notEqual(cell.kind, "champions", `${sport.id} ${year}`);
    }
  }
  assert.equal(titleCell("Football", "2025-26", null, null, NCAA_SEC_BOARD).kind, "empty");
  assert.equal(titleCell("Basketball", "2025-26", null, null, NCAA_SEC_BOARD).kind, "empty");
  assert.equal(titleCell("W Basketball", "2025-26", null, null, NCAA_SEC_BOARD).kind, "empty");
  assert.equal(titleCell("Equestrian", "2025-26", null, null, NCAA_SEC_BOARD).kind, "empty");
  assert.equal(titleCell("M Tennis", "1950-51", null, null, NCAA_SEC_BOARD).kind, "empty");
});

test("SEC all-time counts start at zero until Reed picks champions", () => {
  assert.deepEqual(titleLeaders(null, 8, null, null, NCAA_SEC_BOARD), []);
  assert.equal(schoolTitleCount(schoolByName("Florida")?.id ?? "", null, null, NCAA_SEC_BOARD), 0);
  assert.equal(totalTitles(null, null, NCAA_SEC_BOARD), 0);
  assert.equal(schoolCountWithTitles(null, null, NCAA_SEC_BOARD), 0);
});

test("Tennesssee spreadsheet typo still maps to Tennessee", () => {
  assert.equal(schoolByName("Tennesssee")?.id, schoolByName("Tennessee")?.id);
});

test("1930s SEC board still lists every conference sport for Reed to fill", () => {
  const founding = decadeById("1929", NCAA_SEC_BOARD);
  const sports = sportsForView(founding.years, "all", null, { board: NCAA_SEC_BOARD });
  assert.equal(sports.length, NCAA_SEC_SPORTS.length);
  assert.ok(sports.some((sport) => sport.id === "Football"));
  assert.ok(sports.some((sport) => sport.id === "Equestrian"));
  assert.equal(sportHasDataInDecade("Football", founding, null, NCAA_SEC_BOARD), false);
  assert.equal(sportHasDataInDecade("Equestrian", founding, null, NCAA_SEC_BOARD), false);
});

test("every-sport SEC view lists all 21 sports", () => {
  const every = sportsForView(NCAA_SEC_BOARD.years, "fall", null, {
    everySport: true,
    board: NCAA_SEC_BOARD,
  });
  assert.equal(every.length, NCAA_SEC_SPORTS.length);
  assert.ok(every.some((sport) => sport.id === "Equestrian"));
  assert.ok(every.some((sport) => sport.id === "Soccer"));
  const current = sportsForView(NCAA_SEC_BOARD.years, "all", null, { board: NCAA_SEC_BOARD });
  assert.equal(current.length, NCAA_SEC_SPORTS.length);
});

test("2026-27 SEC winter sports have upcoming championship dates", () => {
  const basketball = titleCell("Basketball", "2026-27", null, null, NCAA_SEC_BOARD);
  assert.equal(basketball.kind, "upcoming");
  if (basketball.kind === "upcoming") assert.equal(basketball.date, "2027-03-14");
  const gymnastics = titleCell("Gymnastics", "2026-27", null, null, NCAA_SEC_BOARD);
  assert.equal(gymnastics.kind, "upcoming");
  if (gymnastics.kind === "upcoming") assert.equal(gymnastics.date, "2027-03-20");
  assert.equal(
    nextPostseasonDate(
      "W Basketball",
      "2026-27",
      null,
      NCAA_SEC_BOARD.data.upcoming,
      NCAA_SEC_NEXT_POSTSEASON,
    ),
    "2027-03-07",
  );
  const football = titleCell("Football", "2026-27", null, null, NCAA_SEC_BOARD);
  assert.equal(football.kind, "empty");
});

test("December 2026 SEC latest strip waits until winter championships are close", () => {
  assert.equal(currentAcademicYear(new Date("2026-12-12T18:00:00Z")), "2026-27");
  const december = latestChampions(new Date("2026-12-12T18:00:00Z"), null, null, NCAA_SEC_BOARD);
  assert.ok(!december.some((item) => item.sport.id === "Football"));
  assert.ok(!december.some((item) => item.cell.kind === "champions"));
  const february = latestChampions(new Date("2027-02-20T18:00:00Z"), null, null, NCAA_SEC_BOARD);
  assert.ok(february.some((item) => item.sport.id === "Basketball" && item.cell.kind === "upcoming"));
  assert.ok(february.some((item) => item.sport.id === "Gymnastics" && item.cell.kind === "upcoming"));
});

test("SEC school titles stay empty until Reed picks champions", () => {
  const florida = schoolByName("Florida");
  assert.ok(florida);
  const groups = schoolTitlesBySport(florida.id, null, NCAA_SEC_BOARD);
  assert.deepEqual(groups, []);
  assert.equal(schoolTitleCount(florida.id, null, null, NCAA_SEC_BOARD), 0);
  const added = applyTitleOverride({}, "Football", "2024-25", "Florida", NCAA_SEC_BOARD);
  const filled = schoolTitlesBySport(florida.id, added, NCAA_SEC_BOARD);
  assert.equal(filled.length, 1);
  assert.equal(filled[0]?.sport.id, "Football");
  assert.deepEqual(filled[0]?.years, ["2024-25"]);
});

test("SEC champion overrides update school counts", () => {
  const georgia = schoolByName("Georgia");
  assert.ok(georgia);
  const before = schoolTitleCount(georgia.id, null, "Football", NCAA_SEC_BOARD);
  const added = applyTitleOverride({}, "Football", "2026-27", "Georgia", NCAA_SEC_BOARD);
  assert.equal(titleCell("Football", "2026-27", added, null, NCAA_SEC_BOARD).kind, "champions");
  assert.equal(schoolTitleCount(georgia.id, added, "Football", NCAA_SEC_BOARD), before + 1);
  const fields = addFieldTeam({}, "Basketball", "2026-27", "Kentucky");
  const cell = titleCell("Basketball", "2026-27", null, fields, NCAA_SEC_BOARD);
  assert.equal(cell.kind, "upcoming");
  if (cell.kind === "upcoming") assert.equal(cell.date, "2027-03-14");
});
