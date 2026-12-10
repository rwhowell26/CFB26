import assert from "node:assert/strict";
import { test } from "node:test";
import {
  NCAA_NEXT_POSTSEASON,
  addFieldTeam,
  eliminateFieldTeam,
  nextPostseasonDate,
  restoreFieldTeam,
  sanitizeFieldOverrides,
  setFieldDate,
} from "./ncaa-fields";
import { titleCell } from "./ncaa-championships";

test("next postseason date prefers Reed's date, then the spreadsheet, then the seeded start", () => {
  assert.equal(nextPostseasonDate("Football", "2026-27"), NCAA_NEXT_POSTSEASON.Football["2026-27"]);
  assert.equal(nextPostseasonDate("FCS Football", "2026-27"), "2027-01-11");
  assert.equal(nextPostseasonDate("M Soccer", "2026-27"), "2026-12-14");
  assert.equal(nextPostseasonDate("Basketball", "2026-27"), "2027-03-16");
  const dated = setFieldDate({}, "Basketball", "2026-27", "2027-03-18");
  assert.equal(nextPostseasonDate("Basketball", "2026-27", dated), "2027-03-18");
});

test("every seeded 2026-27 sport has a next postseason date", () => {
  const sports = Object.keys(NCAA_NEXT_POSTSEASON);
  assert.ok(sports.length >= 40);
  assert.ok(sports.includes("FCS Football"));
  for (const sport of sports) {
    assert.match(NCAA_NEXT_POSTSEASON[sport]?.["2026-27"] ?? "", /^\d{4}-\d{2}-\d{2}$/);
  }
});

test("field add, eliminate, and restore narrow the remaining logos", () => {
  let fields = addFieldTeam({}, "Football", "2026-27", "Indiana");
  fields = addFieldTeam(fields, "Football", "2026-27", "Ohio State");
  fields = addFieldTeam(fields, "Football", "2026-27", "Alabama");
  assert.deepEqual(fields.Football["2026-27"]?.remaining, ["Indiana", "Ohio State", "Alabama"]);
  fields = eliminateFieldTeam(fields, "Football", "2026-27", "Ohio State");
  assert.deepEqual(fields.Football["2026-27"]?.remaining, ["Indiana", "Alabama"]);
  assert.deepEqual(fields.Football["2026-27"]?.eliminated, ["Ohio State"]);
  fields = restoreFieldTeam(fields, "Football", "2026-27", "Ohio State");
  assert.deepEqual(fields.Football["2026-27"]?.remaining, ["Indiana", "Alabama", "Ohio State"]);
  assert.deepEqual(fields.Football["2026-27"]?.eliminated, []);
});

test("a contention field cell shows remaining schools and the next date", () => {
  const fields = addFieldTeam({}, "Basketball", "2026-27", "Duke");
  const cell = titleCell("Basketball", "2026-27", null, fields);
  assert.equal(cell.kind, "field");
  if (cell.kind === "field") {
    assert.deepEqual(cell.names, ["Duke"]);
    assert.equal(cell.date, "2027-03-16");
  }
});

test("sanitize drops unknown sports and keeps remaining names", () => {
  const next = sanitizeFieldOverrides({
    Basketball: { "2026-27": { remaining: ["Duke", "Duke", ""], eliminated: ["Houston"], nextDate: "2027-03-16" } },
    Nope: { "2026-27": { remaining: ["Duke"] } },
  });
  assert.deepEqual(next.Basketball["2026-27"], {
    remaining: ["Duke"],
    eliminated: ["Houston"],
    nextDate: "2027-03-16",
  });
  assert.equal(next.Nope, undefined);
});
