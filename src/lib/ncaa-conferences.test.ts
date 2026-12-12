import assert from "node:assert/strict";
import { test } from "node:test";
import {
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
  sanitizeTitleOverrides,
  schoolTitleCount,
  titleCell,
  titleLeaders,
  totalTitles,
} from "./ncaa-championships";
import { schoolByName } from "./ncaa-schools";

test("NCAA inner tabs keep ACC and Big 3 stubs and add Big 12, Big Ten, and Rivalries", () => {
  assert.deepEqual(
    NCAA_PAGES.map((item) => item.id),
    ["national", "big3", "acc", "sec", "big12", "bigten", "rivalries"],
  );
  assert.equal(NCAA_PAGES.some((item) => item.id === "eggbowl"), false);
  assert.equal(NCAA_RIVALRIES[0]?.id, "eggbowl");
  assert.equal(NCAA_RIVALRIES[0]?.label, "Egg Bowl");
  assert.equal(NCAA_RIVALRIES[0]?.board.id, "eggbowl");
});

test("National and SEC boards are unchanged", () => {
  assert.equal(titleLeaders(null, 1)[0]?.name, "Stanford");
  assert.equal(titleLeaders(null, 1)[0]?.titles, 141);
  const football = titleCell("Football", "2025-26");
  assert.equal(football.kind, "champions");
  if (football.kind === "champions") assert.deepEqual(football.names, ["Indiana"]);
  assert.equal(titleLeaders(null, 1, null, null, NCAA_SEC_BOARD)[0]?.name, "Florida");
  assert.equal(titleLeaders(null, 1, null, null, NCAA_SEC_BOARD)[0]?.titles, 241);
  const secFootball = titleCell("Football", "2025-26", null, null, NCAA_SEC_BOARD);
  assert.equal(secFootball.kind, "champions");
  if (secFootball.kind === "champions") assert.deepEqual(secFootball.names, ["Georgia"]);
});

test("Big 12 board uses conference-scoped sports and recent champions", () => {
  assert.equal(NCAA_BIG12_SPORTS.length, 25);
  assert.equal(NCAA_BIG12_BOARD.years[0], "1996-97");
  assert.equal(NCAA_BIG12_BOARD.years.at(-1), "2028-29");
  const football = titleCell("Football", "2025-26", null, null, NCAA_BIG12_BOARD);
  assert.equal(football.kind, "champions");
  if (football.kind === "champions") {
    assert.deepEqual(football.names, ["Texas Tech"]);
    assert.equal(football.schools[0]?.id, schoolByName("Texas Tech")?.id);
  }
  const utah = titleCell("Football", "2026-27", null, null, NCAA_BIG12_BOARD);
  assert.equal(utah.kind, "champions");
  if (utah.kind === "champions") assert.deepEqual(utah.names, ["Utah"]);
  const basketball = titleCell("Basketball", "2025-26", null, null, NCAA_BIG12_BOARD);
  assert.equal(basketball.kind, "champions");
  if (basketball.kind === "champions") assert.deepEqual(basketball.names, ["Arizona"]);
  assert.ok(totalTitles(null, null, NCAA_BIG12_BOARD) > 400);
  assert.ok(!titleLeaders(null, 8, null, null, NCAA_BIG12_BOARD).some((row) => row.name === "Stanford"));
});

test("Big Ten board uses conference-scoped sports and recent champions", () => {
  assert.equal(NCAA_BIGTEN_SPORTS.length, 9);
  assert.equal(NCAA_BIGTEN_BOARD.years[0], "1896-97");
  assert.equal(NCAA_BIGTEN_BOARD.years.at(-1), "2028-29");
  const football = titleCell("Football", "2025-26", null, null, NCAA_BIGTEN_BOARD);
  assert.equal(football.kind, "champions");
  if (football.kind === "champions") assert.deepEqual(football.names, ["Indiana"]);
  const oregon = titleCell("Football", "2024-25", null, null, NCAA_BIGTEN_BOARD);
  assert.equal(oregon.kind, "champions");
  if (oregon.kind === "champions") assert.deepEqual(oregon.names, ["Oregon"]);
  const basketball = titleCell("Basketball", "2025-26", null, null, NCAA_BIGTEN_BOARD);
  assert.equal(basketball.kind, "champions");
  if (basketball.kind === "champions") assert.deepEqual(basketball.names, ["Michigan"]);
  assert.ok(totalTitles(null, null, NCAA_BIGTEN_BOARD) > 400);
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
});
