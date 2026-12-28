import assert from "node:assert/strict";
import { test } from "node:test";
import {
  conferenceMemberNames,
  conferencePickerPool,
} from "./ncaa-conference-members";
import { schoolByName, searchSchools } from "./ncaa-schools";

function ids(boardId: string): Set<string> {
  return new Set((conferencePickerPool(boardId) ?? []).map((school) => school.id));
}

function requireId(name: string): string {
  const school = schoolByName(name);
  assert.ok(school, `missing school ${name}`);
  return school.id;
}

test("every named conference member resolves to a school", () => {
  for (const boardId of ["acc", "sec", "big12", "bigten"]) {
    const names = conferenceMemberNames(boardId);
    const pool = conferencePickerPool(boardId);
    assert.ok(names && pool);
    assert.equal(pool.length, names.length, boardId);
  }
});

test("National and Rivalries keep the full school search", () => {
  assert.equal(conferencePickerPool("national"), undefined);
  assert.equal(conferencePickerPool("eggbowl"), undefined);
  assert.ok(searchSchools("gonzaga").some((school) => school.id === "2250"));
  assert.ok(searchSchools("alabama").some((school) => school.id === requireId("Alabama")));
});

test("ACC picker is ever-members including Maryland and SMU, not Alabama", () => {
  const pool = conferencePickerPool("acc");
  assert.ok(pool);
  const acc = ids("acc");
  assert.ok(acc.has(requireId("Maryland")));
  assert.ok(acc.has(requireId("South Carolina")));
  assert.ok(acc.has(requireId("SMU")));
  assert.ok(acc.has(requireId("Notre Dame")));
  assert.ok(acc.has(requireId("California")));
  assert.equal(acc.has(requireId("Alabama")), false);
  assert.equal(acc.has(requireId("Gonzaga")), false);
  assert.ok(searchSchools("maryland", pool).some((school) => school.id === requireId("Maryland")));
  assert.equal(searchSchools("alabama", pool).length, 0);
  assert.ok(searchSchools("", pool).length >= 20);
  assert.ok(searchSchools("", pool).length < 40);
});

test("SEC picker includes Texas and former members, not Duke", () => {
  const pool = conferencePickerPool("sec");
  assert.ok(pool);
  const sec = ids("sec");
  assert.ok(sec.has(requireId("Texas")));
  assert.ok(sec.has(requireId("Oklahoma")));
  assert.ok(sec.has(requireId("Georgia Tech")));
  assert.ok(sec.has(requireId("Tulane")));
  assert.equal(sec.has(requireId("Duke")), false);
  assert.equal(searchSchools("duke", pool).length, 0);
  assert.ok(searchSchools("texas", pool).some((school) => school.id === requireId("Texas")));
});

test("Big 12 picker includes Nebraska and Cincinnati, not Michigan", () => {
  const pool = conferencePickerPool("big12");
  assert.ok(pool);
  const big12 = ids("big12");
  assert.ok(big12.has(requireId("Nebraska")));
  assert.ok(big12.has(requireId("Texas")));
  assert.ok(big12.has(requireId("Cincinnati")));
  assert.ok(big12.has(requireId("Denver")));
  assert.equal(big12.has(requireId("Michigan")), false);
  assert.equal(searchSchools("michigan", pool).length, 0);
  assert.ok(searchSchools("neb", pool).some((school) => school.id === requireId("Nebraska")));
});

test("Big Ten picker includes Butler, California, Chicago, Drake, Iowa State, Missouri, USC, and Johns Hopkins", () => {
  const pool = conferencePickerPool("bigten");
  assert.ok(pool);
  const bigten = ids("bigten");
  assert.ok(bigten.has(requireId("Butler")));
  assert.ok(bigten.has(requireId("California")));
  assert.ok(bigten.has(requireId("Chicago")));
  assert.ok(bigten.has(requireId("Drake")));
  assert.ok(bigten.has(requireId("Iowa State")));
  assert.ok(bigten.has(requireId("Missouri")));
  assert.ok(bigten.has(requireId("USC")));
  assert.ok(bigten.has(requireId("Johns Hopkins")));
  assert.ok(bigten.has(requireId("Maryland")));
  assert.ok(bigten.has(requireId("Notre Dame")));
  assert.equal(bigten.has(requireId("Alabama")), false);
  assert.equal(searchSchools("alabama", pool).length, 0);
  assert.ok(searchSchools("hopkins", pool).some((school) => school.id === requireId("Johns Hopkins")));
  assert.ok(searchSchools("butler", pool).some((school) => school.id === requireId("Butler")));
  assert.ok(searchSchools("california", pool).some((school) => school.id === requireId("California")));
  assert.ok(searchSchools("drake", pool).some((school) => school.id === requireId("Drake")));
  assert.ok(searchSchools("iowa st", pool).some((school) => school.id === requireId("Iowa State")));
  assert.ok(searchSchools("missouri", pool).some((school) => school.id === requireId("Missouri")));
});
