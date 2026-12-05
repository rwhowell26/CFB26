import assert from "node:assert/strict";
import { test } from "node:test";
import {
  NCAA_DECADES,
  NCAA_SPORTS,
  currentAcademicYear,
  decadeById,
  formatYearLabel,
  latestChampions,
  schoolTitleCount,
  splitChampionNames,
  sportHasDataInDecade,
  sportsForDecade,
  titleCell,
  titleLeaders,
  totalTitles,
} from "./ncaa-championships";
import { schoolByName } from "./ncaa-schools";

test("National sheet has 39 sports and 16 decades", () => {
  assert.equal(NCAA_SPORTS.length, 39);
  assert.equal(NCAA_DECADES.length, 16);
  assert.equal(NCAA_DECADES[0].label, "2020s");
  assert.equal(NCAA_DECADES.at(-1)?.label, "1870s");
});

test("2025-26 football and basketball match the spreadsheet", () => {
  const football = titleCell("Football", "2025-26");
  assert.equal(football.kind, "champions");
  if (football.kind === "champions") {
    assert.deepEqual(football.names, ["Indiana"]);
    assert.equal(football.schools[0]?.id, "84");
  }
  const basketball = titleCell("Basketball", "2025-26");
  assert.equal(basketball.kind, "champions");
  if (basketball.kind === "champions") {
    assert.deepEqual(basketball.names, ["Michigan"]);
  }
});

test("2026-27 already has fall champions and upcoming finals", () => {
  const xc = titleCell("M Cross Country", "2026-27");
  assert.equal(xc.kind, "champions");
  if (xc.kind === "champions") assert.deepEqual(xc.names, ["New Mexico"]);
  const fieldHockey = titleCell("Field Hockey", "2026-27");
  assert.equal(fieldHockey.kind, "champions");
  if (fieldHockey.kind === "champions") assert.deepEqual(fieldHockey.names, ["Northwestern"]);
  const soccer = titleCell("M Soccer", "2026-27");
  assert.equal(soccer.kind, "upcoming");
  if (soccer.kind === "upcoming") assert.equal(soccer.date, "2026-12-14");
  const waterPolo = titleCell("M Water Polo", "2026-27");
  assert.equal(waterPolo.kind, "upcoming");
  if (waterPolo.kind === "upcoming") assert.equal(waterPolo.date, "2026-12-06");
});

test("split titles keep Texas A&M together", () => {
  assert.deepEqual(splitChampionNames("Texas A&M/USC"), ["Texas A&M", "USC"]);
  const cell = titleCell("M Outdoor T&F", "2024-25");
  assert.equal(cell.kind, "champions");
  if (cell.kind === "champions") {
    assert.deepEqual(cell.names, ["Texas A&M", "USC"]);
    assert.equal(cell.schools.length, 2);
  }
});

test("Stanford leads the all-time count from the National grid", () => {
  const leaders = titleLeaders(null, 5);
  assert.equal(leaders[0]?.name, "Stanford");
  assert.equal(leaders[0]?.titles, 141);
  assert.equal(leaders[1]?.name, "UCLA");
  assert.equal(leaders[1]?.titles, 129);
  assert.equal(leaders[2]?.name, "USC");
  assert.equal(leaders[2]?.titles, 124);
  assert.equal(schoolTitleCount("24"), 141);
  assert.ok(totalTitles() > 1400);
});

test("school aliases map spreadsheet quirks", () => {
  assert.equal(schoolByName("Virgina")?.id, schoolByName("Virginia")?.id);
  assert.equal(schoolByName("Ga Tech")?.id, "59");
  assert.equal(schoolByName("Boston")?.name, "Boston University");
  assert.equal(schoolByName("Pennsylvania")?.id, schoolByName("Penn")?.id);
  assert.equal(schoolByName("UConn")?.id, "41");
});

test("old decades hide sports that did not exist yet", () => {
  const founding = decadeById("1869");
  const sports = sportsForDecade(founding);
  assert.deepEqual(sports.map((sport) => sport.id), ["Football"]);
  assert.equal(sportHasDataInDecade("Basketball", founding), false);
});

test("year labels compress 2009-2010", () => {
  assert.equal(formatYearLabel("2009-2010"), "2009–10");
  assert.equal(formatYearLabel("2019-20"), "2019–20");
  assert.equal(formatYearLabel("1899-1900"), "1899–00");
});

test("December 2026 is academic year 2026-27", () => {
  assert.equal(currentAcademicYear(new Date("2026-12-05T20:00:00Z")), "2026-27");
  const latest = latestChampions(new Date("2026-12-05T20:00:00Z"));
  assert.ok(latest.some((item) => item.sport.id === "M Cross Country"));
  assert.ok(latest.some((item) => item.cell.kind === "upcoming"));
});
