import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addGoal,
  addKeeper,
  addRecruit,
  advanceWeek,
  changeOffer,
  emptyDynasty,
  hoursUsed,
  importDynastyJson,
  nilRead,
  offersOut,
  pointsLeft,
  resetFloor,
  retreatWeek,
  signedCount,
  startNextSeason,
  STEPS,
  updateRecruit,
  visitsScheduled,
  weekBrief,
} from "./dynasty";

function named(name: string, id = name) {
  return addRecruit(emptyDynasty(), { name, id, position: "QB", stars: 4 });
}

test("nil offer above expected sets a floor that a later cut trips", () => {
  const base = named("Reed").recruits[0];
  const raised = changeOffer({ ...base, expected: 100 }, 150);
  assert.equal(nilRead(raised).kind, "bonus");
  const cut = changeOffer(raised, 100);
  assert.equal(nilRead(cut).kind, "below-floor");
  assert.equal(nilRead(cut).floor, 150);
  assert.equal(nilRead(resetFloor(cut)).kind, "even");
});

test("nil offer above twice expected is over the cap", () => {
  const recruit = changeOffer({ ...named("Lee").recruits[0], expected: 80 }, 200);
  assert.equal(nilRead(recruit).kind, "over-cap");
  assert.equal(nilRead(recruit).max, 160);
});

test("lost prospects refund their offer and signed ones still count", () => {
  let state = addRecruit(emptyDynasty(), { name: "A", id: "a" });
  state = addRecruit(state, { name: "B", id: "b" });
  state = updateRecruit(state, "a", (recruit) => changeOffer({ ...recruit, expected: 40, stage: "hard" }, 40));
  state = updateRecruit(state, "b", (recruit) => changeOffer({ ...recruit, expected: 20, stage: "lost" }, 20));
  assert.equal(offersOut(state), 40);
  assert.equal(signedCount(state), 1);
});

test("advance week clears hours and visits and keeps the offer", () => {
  let state = addRecruit(emptyDynasty(), { name: "Cole", id: "cole" });
  state = updateRecruit(state, "cole", (recruit) => ({
    ...changeOffer({ ...recruit, expected: 50 }, 50),
    action: "house",
    visit: true,
    stage: "top5",
  }));
  const next = advanceWeek(state);
  assert.equal(next.step, 1);
  assert.equal(next.recruits[0].action, "none");
  assert.equal(next.recruits[0].visit, false);
  assert.equal(next.recruits[0].offer, 50);
  assert.equal(next.recruits[0].stage, "top5");
  assert.equal(hoursUsed(next), 0);
  assert.equal(visitsScheduled(next), 0);
  assert.equal(retreatWeek(next).step, 0);
});

test("the last week does not advance past offseason", () => {
  const state = { ...emptyDynasty(), step: STEPS.length - 1 };
  assert.equal(advanceWeek(state).step, STEPS.length - 1);
});

test("next season drops signed and lost players and resets the budget", () => {
  let state = { ...emptyDynasty(), school: "Tulane", points: 1800, season: 2, step: 4 };
  state = addRecruit(state, { name: "Signed", id: "s" });
  state = addRecruit(state, { name: "Open", id: "o" });
  state = addRecruit(state, { name: "Lost", id: "l" });
  state = updateRecruit(state, "s", (recruit) => ({ ...recruit, stage: "hard", offer: 90 }));
  state = updateRecruit(state, "l", (recruit) => ({ ...recruit, stage: "lost", portal: true }));
  state = updateRecruit(state, "o", (recruit) => ({ ...recruit, action: "dm", visit: true, portal: true }));
  state = addGoal(state, "Beat the rival", "g1");
  state = updateGoalDone(state);
  state = addKeeper(state, { name: "Senior", id: "k1" });
  const next = startNextSeason(state);
  assert.equal(next.season, 3);
  assert.equal(next.step, 0);
  assert.equal(next.points, null);
  assert.equal(next.lastPoints, 1800);
  assert.deepEqual(next.recruits.map((recruit) => recruit.name), ["Open"]);
  assert.equal(next.recruits[0].action, "none");
  assert.equal(next.recruits[0].portal, false);
  assert.equal(next.goals[0].done, false);
  assert.equal(next.keepers.length, 1);
  assert.equal(next.school, "Tulane");
});

test("week brief leads with the traps and stays short", () => {
  let state = { ...emptyDynasty(), school: "Rice", points: 900, weeklyHours: 40, openSpots: 1, step: 1 };
  for (let i = 0; i < 5; i += 1) {
    state = addRecruit(state, { name: `Visit ${i}`, id: `v${i}` });
    state = updateRecruit(state, `v${i}`, (recruit) => ({ ...recruit, visit: true }));
  }
  state = addRecruit(state, { name: "Ace", id: "ace" });
  state = updateRecruit(state, "ace", (recruit) => ({ ...recruit, stage: "top5", action: "social" }));
  state = addRecruit(state, { name: "Beau", id: "beau" });
  state = updateRecruit(state, "beau", (recruit) => ({ ...recruit, stage: "verbal" }));
  const brief = weekBrief(state);
  assert.equal(brief[0].id, "visits");
  assert.ok(brief.length <= 6);
  assert.ok(brief.some((item) => item.id === "pitch"));
  assert.ok(brief.some((item) => item.id === "verbals"));
});

test("preseason refuses offers and a clean week stays quiet", () => {
  let early = { ...emptyDynasty(), school: "Navy", points: 500 };
  early = addRecruit(early, { name: "Pat", id: "pat" });
  early = updateRecruit(early, "pat", (recruit) => changeOffer(recruit, 25));
  assert.equal(weekBrief(early)[0].id, "early-offers");

  const quiet = { ...emptyDynasty(), school: "Navy", points: 500, step: 3 };
  assert.equal(weekBrief(quiet)[0].tone, "clear");
});

test("points left subtracts staff, facilities, roster NIL, and live offers", () => {
  let state = { ...emptyDynasty(), points: 1000, staff: 200, facilities: 100, rosterNil: 50 };
  state = addRecruit(state, { name: "Cam", id: "cam" });
  state = updateRecruit(state, "cam", (recruit) => changeOffer(recruit, 80));
  assert.equal(pointsLeft(state), 570);
  assert.equal(pointsLeft(emptyDynasty()), null);
});

test("import rejects a random file and keeps a partial backup", () => {
  assert.throws(() => importDynastyJson("{"), /dynasty backup/);
  assert.throws(() => importDynastyJson('{"school":"Oregon"}'), /dynasty backup/);
  const state = importDynastyJson('{"school":"Oregon","season":4,"step":99,"recruits":[{"name":"QB1","stars":5}]}');
  assert.equal(state.school, "Oregon");
  assert.equal(state.season, 4);
  assert.equal(state.step, STEPS.length - 1);
  assert.equal(state.recruits[0].stars, 5);
  assert.equal(state.recruits[0].position, "ATH");
});

function updateGoalDone(state: ReturnType<typeof emptyDynasty>) {
  return { ...state, goals: state.goals.map((goal) => ({ ...goal, done: true })) };
}
