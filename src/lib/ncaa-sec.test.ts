import assert from "node:assert/strict";
import { test } from "node:test";
import {
  NCAA_SEC_BOARD,
  NCAA_SEC_SPORTS,
  applyTitleOverride,
  compareAcademicYears,
  currentAcademicYear,
  decadeById,
  latestChampions,
  schoolCountWithTitles,
  schoolTitleCount,
  schoolTitlesBySport,
  sportHasDataInDecade,
  sportsForDecade,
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

test("2025-26 SEC champions match the spreadsheet", () => {
  const football = titleCell("Football", "2025-26", null, null, NCAA_SEC_BOARD);
  assert.equal(football.kind, "champions");
  if (football.kind === "champions") {
    assert.deepEqual(football.names, ["Georgia"]);
    assert.equal(football.schools[0]?.id, "61");
  }
  const basketball = titleCell("Basketball", "2025-26", null, null, NCAA_SEC_BOARD);
  assert.equal(basketball.kind, "champions");
  if (basketball.kind === "champions") {
    assert.deepEqual(basketball.names, ["Arkansas"]);
  }
  const wbb = titleCell("W Basketball", "2025-26", null, null, NCAA_SEC_BOARD);
  assert.equal(wbb.kind, "champions");
  if (wbb.kind === "champions") {
    assert.deepEqual(wbb.names, ["Texas"]);
  }
  const eq = titleCell("Equestrian", "2025-26", null, null, NCAA_SEC_BOARD);
  assert.equal(eq.kind, "champions");
  if (eq.kind === "champions") {
    assert.deepEqual(eq.names, ["Texas A&M"]);
  }
});

test("Florida leads the SEC all-time count from the conference grid", () => {
  const leaders = titleLeaders(null, 8, null, null, NCAA_SEC_BOARD);
  assert.equal(leaders[0]?.name, "Florida");
  assert.equal(leaders[0]?.titles, 241);
  assert.equal(leaders[0]?.rank, 1);
  assert.equal(leaders[1]?.name, "Georgia");
  assert.equal(leaders[1]?.titles, 146);
  assert.equal(leaders[2]?.name, "Tennessee");
  assert.equal(leaders[2]?.titles, 133);
  assert.equal(leaders[3]?.name, "LSU");
  assert.equal(leaders[3]?.titles, 129);
  assert.equal(schoolTitleCount(schoolByName("Florida")?.id ?? "", null, null, NCAA_SEC_BOARD), 241);
  assert.equal(totalTitles(null, null, NCAA_SEC_BOARD), 1196);
});

test("SEC all-time list is the full conference grid", () => {
  const all = titleLeaders(null, null, null, null, NCAA_SEC_BOARD);
  assert.equal(schoolCountWithTitles(null, null, NCAA_SEC_BOARD), all.length);
  assert.ok(all.length >= 16);
  const byName = new Map(all.map((row) => [row.name, row]));
  assert.equal(byName.get("Alabama")?.titles, 105);
  assert.equal(byName.get("Arkansas")?.titles, 103);
  assert.equal(byName.get("Mississippi State")?.titles, 30);
  assert.equal(byName.get("Texas A&M")?.titles, 21);
  assert.equal(byName.get("Georgia Tech")?.titles, 19);
  assert.equal(byName.get("Oklahoma")?.titles, 1);
  assert.ok(!byName.has("Stanford"));
});

test("Tennesssee spreadsheet typo counts as Tennessee", () => {
  const cell = titleCell("M Tennis", "1950-51", null, null, NCAA_SEC_BOARD);
  assert.equal(cell.kind, "champions");
  if (cell.kind === "champions") {
    assert.deepEqual(cell.names, ["Tennesssee", "Tulane"]);
    assert.equal(cell.schools[0]?.id, schoolByName("Tennessee")?.id);
  }
});

test("1930s SEC board only shows sports that existed then", () => {
  const founding = decadeById("1929", NCAA_SEC_BOARD);
  const sports = sportsForDecade(founding, "all", null, NCAA_SEC_BOARD);
  assert.ok(sports.some((sport) => sport.id === "Football"));
  assert.ok(sports.some((sport) => sport.id === "Basketball"));
  assert.equal(sportHasDataInDecade("Equestrian", founding, null, NCAA_SEC_BOARD), false);
  assert.equal(sportHasDataInDecade("Soccer", founding, null, NCAA_SEC_BOARD), false);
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

test("SEC school titles are grouped by conference sport", () => {
  const florida = schoolByName("Florida");
  assert.ok(florida);
  const groups = schoolTitlesBySport(florida.id, null, NCAA_SEC_BOARD);
  const total = groups.reduce((sum, group) => sum + group.years.length, 0);
  assert.equal(total, 241);
  assert.equal(total, schoolTitleCount(florida.id, null, null, NCAA_SEC_BOARD));
  assert.ok(groups.some((group) => group.sport.id === "Gymnastics"));
  assert.ok(groups.some((group) => group.sport.id === "Swimming/Diving"));
  const sportOrder = groups.map((group) => group.sport.id);
  const expectedOrder = NCAA_SEC_SPORTS.filter((sport) => sportOrder.includes(sport.id)).map(
    (sport) => sport.id,
  );
  assert.deepEqual(sportOrder, expectedOrder);
  for (const group of groups) {
    for (let index = 1; index < group.years.length; index += 1) {
      assert.ok(compareAcademicYears(group.years[index - 1] ?? "", group.years[index] ?? "") > 0);
    }
  }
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
