import assert from "node:assert/strict";
import { test } from "node:test";
import { ALL_TIME_DECADE_HIDE_AFTER, allTimeColumnPlan } from "./ncaa-alltime-fit";

test("football-length lists stay one column in a laptop rail", () => {
  const plan = allTimeColumnPlan(46, 520);
  assert.equal(plan.cols, 1);
  assert.equal(plan.rowsPerCol, 46);
  assert.equal(plan.columnWidthRem, 18);
});

test("overall lists split into columns so rows stay readable", () => {
  const plan = allTimeColumnPlan(181, 560);
  assert.equal(plan.cols, 4);
  assert.equal(plan.rowsPerCol, 46);
  assert.ok(plan.columnWidthRem > 18);
});

test("short lists do not add columns", () => {
  const plan = allTimeColumnPlan(8, 400);
  assert.equal(plan.cols, 1);
  assert.equal(plan.rowsPerCol, 8);
});

test("decade rail hides once the all-time list is the full leaderboard", () => {
  assert.ok(46 > ALL_TIME_DECADE_HIDE_AFTER);
  assert.ok(181 > ALL_TIME_DECADE_HIDE_AFTER);
});
