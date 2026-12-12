import assert from "node:assert/strict";
import { test } from "node:test";
import {
  NCAA_CHRONO_DECADES,
  NCAA_DECADES,
  NCAA_SPORTS,
  NCAA_YEARS,
  applyTitleOverride,
  compareAcademicYears,
  contentionSchools,
  currentAcademicYear,
  decadeById,
  decadeForYear,
  formatYearLabel,
  isDecadeStartYear,
  latestChampions,
  mergeContentionLeaders,
  mosaicGrid,
  schoolCountWithTitles,
  schoolTitleCount,
  schoolTitlesBySport,
  splitChampionNames,
  sportHasDataInDecade,
  sportsForDecade,
  sportsForView,
  sportsForYears,
  titleCell,
  titleLeaders,
  totalTitles,
} from "./ncaa-championships";
import { addFieldTeam } from "./ncaa-fields";
import { NCAA_SCHOOLS, schoolByName, searchSchools } from "./ncaa-schools";

test("National sheet has 40 sports and 16 decades", () => {
  assert.equal(NCAA_SPORTS.length, 40);
  assert.equal(NCAA_SPORTS[1]?.id, "FCS Football");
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

test("mosaic grid packs a field or split title into one cell", () => {
  assert.deepEqual(mosaicGrid(0), { cols: 1, rows: 1 });
  assert.deepEqual(mosaicGrid(1), { cols: 1, rows: 1 });
  assert.deepEqual(mosaicGrid(2), { cols: 2, rows: 1 });
  assert.deepEqual(mosaicGrid(4), { cols: 2, rows: 2 });
  assert.deepEqual(mosaicGrid(6), { cols: 3, rows: 2 });
  assert.deepEqual(mosaicGrid(8), { cols: 4, rows: 2 });
  assert.deepEqual(mosaicGrid(16), { cols: 6, rows: 3 });
});

test("Stanford leads the all-time count from the National grid", () => {
  const leaders = titleLeaders(null, 5);
  assert.equal(leaders[0]?.name, "Stanford");
  assert.equal(leaders[0]?.titles, 141);
  assert.equal(leaders[0]?.rank, 1);
  assert.equal(leaders[1]?.name, "UCLA");
  assert.equal(leaders[1]?.titles, 129);
  assert.equal(leaders[2]?.name, "USC");
  assert.equal(leaders[2]?.titles, 124);
  assert.equal(schoolTitleCount("24"), 141);
  assert.ok(totalTitles() > 1400);
});

test("all-time list is the full National grid, matching the spreadsheet top schools", () => {
  const all = titleLeaders(null, null);
  assert.ok(all.length >= 160);
  assert.equal(schoolCountWithTitles(), all.length);
  const byName = new Map(all.map((row) => [row.name, row]));
  assert.equal(byName.get("Stanford")?.titles, 141);
  assert.equal(byName.get("UCLA")?.titles, 129);
  assert.equal(byName.get("USC")?.titles, 124);
  assert.equal(byName.get("Texas")?.titles, 67);
  assert.equal(byName.get("Penn State")?.titles, 59);
  assert.equal(byName.get("Oklahoma State")?.titles, 58);
  assert.equal(byName.get("Arkansas")?.titles, 57);
  assert.equal(byName.get("LSU")?.titles, 53);
  assert.equal(byName.get("North Carolina")?.titles, 53);
  assert.equal(byName.get("West Virginia")?.titles, 21);
  const virginia = byName.get("Virginia");
  assert.ok(virginia && virginia.titles >= 35 && virginia.titles < 50);
  assert.ok(byName.get("Penn"));
  assert.ok(byName.get("Missouri"));
  assert.ok(byName.get("Indiana State"));
  assert.ok(byName.get("San Diego State"));
});

test("adding or clearing a champion updates school counts", () => {
  const indiana = schoolTitleCount("84");
  const added = applyTitleOverride({}, "Football", "2026-27", "Indiana");
  assert.equal(titleCell("Football", "2026-27", added).kind, "champions");
  assert.equal(schoolTitleCount("84", added), indiana + 1);
  assert.equal(totalTitles(added), totalTitles() + 1);
  const all = titleLeaders(null, null, added);
  assert.equal(all.find((row) => row.school.id === "84")?.titles, indiana + 1);

  const cleared = applyTitleOverride({}, "Football", "2025-26", "");
  assert.equal(titleCell("Football", "2025-26", cleared).kind, "empty");
  assert.equal(schoolTitleCount("84", cleared), indiana - 1);
});

test("school aliases map spreadsheet quirks", () => {
  assert.equal(schoolByName("Virgina")?.id, schoolByName("Virginia")?.id);
  assert.equal(schoolByName("Ga Tech")?.id, "59");
  assert.equal(schoolByName("Boston")?.name, "Boston University");
  assert.equal(schoolByName("Pennsylvania")?.id, schoolByName("Penn")?.id);
  assert.equal(schoolByName("UConn")?.id, "41");
  assert.equal(schoolByName("Lafeyette")?.id, schoolByName("Lafayette")?.id);
  assert.equal(schoolByName("Miami (FL)")?.id, schoolByName("Miami")?.id);
  assert.equal(schoolByName("San Fransisco")?.id, schoolByName("San Francisco")?.id);
  assert.equal(schoolByName("Tennesssee")?.id, schoolByName("Tennessee")?.id);
  assert.equal(schoolByName("Mississipi State")?.id, schoolByName("Mississippi State")?.id);
});

test("old decades hide sports that did not exist yet", () => {
  const founding = decadeById("1869");
  const sports = sportsForDecade(founding);
  assert.deepEqual(sports.map((sport) => sport.id), ["Football"]);
  assert.equal(sportHasDataInDecade("Basketball", founding), false);
  assert.equal(sportHasDataInDecade("FCS Football", founding), false);
});

test("years form one chronological timeline across every decade", () => {
  assert.equal(NCAA_CHRONO_DECADES[0]?.label, "1870s");
  assert.equal(NCAA_CHRONO_DECADES.at(-1)?.label, "2020s");
  assert.equal(NCAA_YEARS[0], "1869-70");
  assert.equal(NCAA_YEARS.at(-1), "2028-29");
  assert.equal(
    NCAA_YEARS.length,
    NCAA_DECADES.reduce((total, decade) => total + decade.years.length, 0),
  );
  for (let index = 1; index < NCAA_YEARS.length; index += 1) {
    assert.ok(compareAcademicYears(NCAA_YEARS[index - 1] ?? "", NCAA_YEARS[index] ?? "") < 0);
  }
  assert.equal(decadeForYear("1869-70").label, "1870s");
  assert.equal(decadeForYear("2025-26").label, "2020s");
  assert.equal(decadeForYear("2009-2010").label, "2010s");
  assert.equal(isDecadeStartYear("1869-70"), true);
  assert.equal(isDecadeStartYear("1870-71"), false);
  const timeline = sportsForYears(NCAA_YEARS);
  assert.equal(timeline.length, NCAA_SPORTS.length);
  assert.ok(timeline.some((sport) => sport.id === "Basketball"));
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
  assert.ok(latest.some((item) => item.sport.id === "M Soccer" && item.cell.kind === "upcoming"));
  assert.ok(latest.some((item) => item.sport.id === "FCS Football" && item.cell.kind === "upcoming"));
  assert.ok(!latest.some((item) => item.sport.id === "Basketball"));
});

test("selecting a sport ranks all-time titles for that sport only", () => {
  const football = titleLeaders(null, null, null, "Football");
  const overall = titleLeaders(null, 1);
  assert.ok(football.length > 20);
  assert.ok(football[0]?.titles && football[0].titles < (overall[0]?.titles ?? 0));
  assert.equal(football[0]?.rank, 1);
  const yale = football.find((row) => row.name === "Yale");
  const alabama = football.find((row) => row.name === "Alabama");
  assert.ok(yale && yale.titles >= 18 && yale.rank >= 1);
  assert.ok(alabama && alabama.titles >= 13 && alabama.rank >= 1);
  assert.equal(schoolTitleCount(yale.school.id, null, "Football"), yale.titles);
  assert.equal(schoolCountWithTitles(null, "Football"), football.length);
  assert.equal(totalTitles(null, "Football"), football.reduce((sum, row) => sum + row.titles, 0));

  const basketball = titleLeaders(null, 5, null, "Basketball");
  assert.equal(basketball[0]?.name, "UCLA");
  assert.ok((basketball[0]?.titles ?? 0) >= 11);
  assert.ok(basketball.every((row) => row.titles <= (basketball[0]?.titles ?? 0)));
});

test("all-time sport ranks include every school with a title, not a short preview", () => {
  const football = titleLeaders(null, null, null, "Football");
  assert.equal(football.length, schoolCountWithTitles(null, "Football"));
  assert.ok(football.length > 20);
  assert.ok((football.at(-1)?.titles ?? 0) >= 1);
  assert.ok((football.at(-1)?.rank ?? 0) >= 1);
  const overall = titleLeaders(null, null);
  assert.equal(overall.length, schoolCountWithTitles());
  assert.ok(overall.length >= 160);
  assert.ok((overall.at(-1)?.titles ?? 0) >= 1);
});

test("sport all-time list marks this year's remaining field as in contention", () => {
  let fields = addFieldTeam({}, "Basketball", "2026-27", "Duke");
  fields = addFieldTeam(fields, "Basketball", "2026-27", "Gonzaga");
  const now = new Date("2026-12-10T18:00:00Z");
  const contention = contentionSchools("Basketball", null, fields, now);
  assert.deepEqual(
    contention.map((school) => school.name),
    ["Duke", "Gonzaga"],
  );
  assert.equal(contentionSchools(null, null, fields, now).length, 0);
  assert.equal(contentionSchools("Football", null, fields, now).length, 0);

  const ranked = titleLeaders(null, null, null, "Basketball");
  const merged = mergeContentionLeaders(ranked, contention);
  assert.ok(merged.some((row) => row.name === "UCLA" && row.titles >= 11 && row.rank === 1));
  const gonzaga = merged.find((row) => row.name === "Gonzaga");
  assert.ok(gonzaga);
  assert.equal(gonzaga.titles, 0);
  assert.equal(gonzaga.rank, 0);
  assert.equal(merged.at(-1)?.name, "Gonzaga");
  const duke = merged.find((row) => row.name === "Duke");
  assert.ok(duke && duke.titles >= 1 && duke.rank >= 1);
});

test("every-sport view lists all 40 sports; selecting a sport does not hide others", () => {
  const every = sportsForView(NCAA_YEARS, "fall", null, { everySport: true });
  assert.equal(every.length, NCAA_SPORTS.length);
  assert.ok(every.some((sport) => sport.id === "Basketball"));
  assert.ok(every.some((sport) => sport.id === "FCS Football"));

  const currentView = sportsForView(NCAA_YEARS, "all");
  assert.ok(currentView.length > 1);
  assert.ok(currentView.some((sport) => sport.id === "Football"));
  assert.ok(currentView.some((sport) => sport.id === "Basketball"));
  assert.ok(currentView.some((sport) => sport.id === "FCS Football"));
  assert.deepEqual(
    sportsForView(NCAA_YEARS, "all", null, { everySport: false }).map((sport) => sport.id),
    currentView.map((sport) => sport.id),
  );

  const fall = sportsForView(NCAA_YEARS, "fall");
  assert.ok(fall.every((sport) => sport.season === "fall"));
  assert.ok(fall.length < NCAA_SPORTS.length);
  assert.ok(fall.some((sport) => sport.id === "FCS Football"));
});

test("FCS football is its own championship with NCAA.com history", () => {
  const montana = titleCell("FCS Football", "2025-26");
  assert.equal(montana.kind, "champions");
  if (montana.kind === "champions") {
    assert.deepEqual(montana.names, ["Montana State"]);
    assert.equal(montana.schools[0]?.id, "147");
  }
  const first = titleCell("FCS Football", "1978-79");
  assert.equal(first.kind, "champions");
  if (first.kind === "champions") {
    assert.deepEqual(first.names, ["Florida A&M"]);
    assert.equal(first.schools[0]?.id, "50");
  }
  const app = titleCell("FCS Football", "2005-06");
  assert.equal(app.kind, "champions");
  if (app.kind === "champions") {
    assert.equal(app.schools[0]?.id, "2026");
  }
  const ulm = titleCell("FCS Football", "1987-88");
  assert.equal(ulm.kind, "champions");
  if (ulm.kind === "champions") {
    assert.equal(ulm.schools[0]?.id, "2433");
  }
  const upcoming = titleCell("FCS Football", "2026-27");
  assert.equal(upcoming.kind, "upcoming");
  if (upcoming.kind === "upcoming") assert.equal(upcoming.date, "2027-01-11");

  const leaders = titleLeaders(null, null, null, "FCS Football");
  assert.equal(leaders[0]?.name, "North Dakota State");
  assert.equal(leaders[0]?.titles, 10);
  assert.equal(leaders.find((row) => row.name === "Georgia Southern")?.titles, 6);
  assert.equal(schoolTitleCount("2449", null, "FCS Football"), 10);
  assert.equal(totalTitles(null, "FCS Football"), 48);
});

test("school titles are grouped by sport with years newest first", () => {
  const stanford = schoolByName("Stanford");
  assert.ok(stanford);
  const groups = schoolTitlesBySport(stanford.id);
  const total = groups.reduce((sum, group) => sum + group.years.length, 0);
  assert.equal(total, 141);
  assert.equal(total, schoolTitleCount(stanford.id));
  assert.ok(groups.length >= 8);
  assert.ok(groups.every((group) => group.years.length >= 1));
  for (const group of groups) {
    for (let index = 1; index < group.years.length; index += 1) {
      assert.ok(compareAcademicYears(group.years[index - 1] ?? "", group.years[index] ?? "") > 0);
    }
  }
  const sportOrder = groups.map((group) => group.sport.id);
  const expectedOrder = NCAA_SPORTS.filter((sport) => sportOrder.includes(sport.id)).map((sport) => sport.id);
  assert.deepEqual(sportOrder, expectedOrder);

  const basketball = groups.find((group) => group.sport.id === "Basketball");
  assert.ok(basketball);
  assert.ok(basketball.years.includes("1941-42"));

  const soccer = groups.find((group) => group.sport.id === "M Soccer");
  assert.ok(soccer);
  assert.ok(soccer.years.includes("2017-18"));
  assert.ok(soccer.years.includes("2016-17"));
  assert.ok(soccer.years.includes("2015-16"));
  assert.equal(soccer.years[0], "2017-18");

  const alabama = schoolByName("Alabama");
  assert.ok(alabama);
  const alabamaGroups = schoolTitlesBySport(alabama.id);
  const football = alabamaGroups.find((group) => group.sport.id === "Football");
  assert.ok(football);
  assert.ok(football.years.includes("2020-21"));
  assert.ok(football.years.includes("2015-16"));
  assert.ok(football.years.includes("1925-26"));
  assert.equal(football.years[0], "2020-21");
  assert.ok(alabamaGroups.length >= 2);

  assert.deepEqual(schoolTitlesBySport("no-such-school"), []);
});

test("school title groups follow champion overrides and split titles", () => {
  const indiana = schoolByName("Indiana");
  assert.ok(indiana);
  const before = schoolTitlesBySport(indiana.id);
  const footballBefore = before.find((group) => group.sport.id === "Football")?.years.length ?? 0;
  const added = applyTitleOverride({}, "Football", "2026-27", "Indiana");
  const after = schoolTitlesBySport(indiana.id, added);
  const footballAfter = after.find((group) => group.sport.id === "Football");
  assert.ok(footballAfter);
  assert.equal(footballAfter.years[0], "2026-27");
  assert.equal(footballAfter.years.length, footballBefore + 1);

  const split = applyTitleOverride({}, "M Outdoor T&F", "2026-27", "Texas A&M/USC");
  const texasAm = schoolByName("Texas A&M");
  const usc = schoolByName("USC");
  assert.ok(texasAm && usc);
  assert.ok(
    schoolTitlesBySport(texasAm.id, split)
      .find((group) => group.sport.id === "M Outdoor T&F")
      ?.years.includes("2026-27"),
  );
  assert.ok(
    schoolTitlesBySport(usc.id, split)
      .find((group) => group.sport.id === "M Outdoor T&F")
      ?.years.includes("2026-27"),
  );

  const cleared = applyTitleOverride({}, "Football", "2025-26", "");
  const indianaCleared = schoolTitlesBySport(indiana.id, cleared).find(
    (group) => group.sport.id === "Football",
  );
  assert.ok(!indianaCleared?.years.includes("2025-26"));
});

test("championships picker pool includes every CBB D1 school", () => {
  assert.ok(NCAA_SCHOOLS.length >= 360);
  assert.equal(schoolByName("Gonzaga")?.id, "2250");
  assert.equal(schoolByName("VCU")?.id, "2670");
  assert.equal(schoolByName("Grand Canyon")?.id, "2253");
  assert.equal(schoolByName("North Dakota State")?.id, "2449");
  assert.equal(schoolByName("Appalachian State")?.id, "2026");
  assert.equal(schoolByName("Connecticut")?.id, "41");
  assert.ok(searchSchools("gonzaga").some((school) => school.id === "2250"));
  assert.ok(searchSchools("xavier").some((school) => school.id === "2752"));
});
