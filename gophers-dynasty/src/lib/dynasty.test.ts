import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addPlayer,
  advanceYear,
  commitPlayer,
  emptyStore,
  enrollPlayer,
  nilTotal,
  playersOn,
} from "./dynasty.ts";
import type { Player } from "./types.ts";

function player(partial: Partial<Player> & Pick<Player, "id" | "name" | "board">): Player {
  return {
    position: "QB",
    overall: 80,
    classYear: "JR",
    yearsLeft: 2,
    depth: 1,
    nil: 10000,
    ...partial,
  };
}

test("empty store has no players and starts in 2026", () => {
  const store = emptyStore();
  assert.equal(store.players.length, 0);
  assert.equal(store.season, 2026);
});

test("addPlayer appends a named Gopher at the next depth", () => {
  let store = emptyStore();
  store = addPlayer(store, {
    name: "  Darius Taylor  ",
    position: "HB",
    overall: 88,
    classYear: "JR",
    yearsLeft: 2,
    nil: 45000,
    board: "roster",
  });
  store = addPlayer(store, {
    name: "Backup",
    position: "HB",
    overall: 74,
    classYear: "FR",
    yearsLeft: 4,
    nil: 5000,
    board: "roster",
  });
  const backs = playersOn(store, "roster").filter((item) => item.position === "HB");
  assert.equal(backs[0].name, "Darius Taylor");
  assert.equal(backs[0].depth, 1);
  assert.equal(backs[1].depth, 2);
  assert.equal(nilTotal(store.players), 50000);
});

test("commit moves a prospect onto the incoming class", () => {
  let store = emptyStore();
  store = addPlayer(store, {
    id: "hs1",
    name: "Prospect",
    position: "WR",
    overall: 84,
    classYear: "FR",
    yearsLeft: 4,
    nil: 20000,
    board: "hs",
  });
  store = commitPlayer(store, "hs1");
  assert.equal(store.players[0].board, "commit");
  assert.equal(playersOn(store, "hs").length, 0);
});

test("enroll now puts a commit on the roster behind current players", () => {
  let store = emptyStore();
  store = addPlayer(store, {
    id: "qb1",
    name: "Starter",
    position: "QB",
    overall: 90,
    classYear: "SR",
    yearsLeft: 1,
    nil: 80000,
    board: "roster",
  });
  store = addPlayer(store, {
    id: "qb2",
    name: "Commit",
    position: "QB",
    overall: 83,
    classYear: "FR",
    yearsLeft: 4,
    nil: 25000,
    board: "commit",
  });
  store = enrollPlayer(store, "qb2");
  const qbs = playersOn(store, "roster").filter((item) => item.position === "QB");
  assert.equal(qbs.map((item) => item.name).join(","), "Starter,Commit");
  assert.equal(qbs[1].depth, 2);
});

test("advance year graduates last-year players, ticks eligibility, and enrolls the class", () => {
  let store = emptyStore();
  store = addPlayer(store, {
    id: "sr",
    name: "Senior",
    position: "LT",
    overall: 91,
    classYear: "SR",
    yearsLeft: 1,
    nil: 60000,
    board: "roster",
  });
  store = addPlayer(store, {
    id: "jr",
    name: "Junior",
    position: "LT",
    overall: 84,
    classYear: "JR",
    yearsLeft: 2,
    nil: 30000,
    board: "roster",
  });
  store = addPlayer(store, {
    id: "rsfr",
    name: "Redshirt",
    position: "LT",
    overall: 76,
    classYear: "RS-FR",
    yearsLeft: 4,
    nil: 8000,
    board: "roster",
  });
  store = addPlayer(store, {
    id: "hs",
    name: "Still recruiting",
    position: "LT",
    overall: 87,
    classYear: "FR",
    yearsLeft: 4,
    nil: 40000,
    board: "hs",
  });
  store = addPlayer(store, {
    id: "in",
    name: "Signee",
    position: "LT",
    overall: 82,
    classYear: "FR",
    yearsLeft: 4,
    nil: 22000,
    board: "commit",
  });
  const result = advanceYear(store);
  assert.equal(result.store.season, 2027);
  assert.deepEqual(
    result.graduated.map((player) => player.name),
    ["Senior"],
  );
  assert.deepEqual(
    result.enrolled.map((player) => player.name),
    ["Signee"],
  );
  const roster = playersOn(result.store, "roster");
  const junior = roster.find((player) => player.name === "Junior")!;
  const redshirt = roster.find((player) => player.name === "Redshirt")!;
  const signee = roster.find((player) => player.name === "Signee")!;
  assert.equal(junior.classYear, "SR");
  assert.equal(junior.yearsLeft, 1);
  assert.equal(redshirt.classYear, "RS-SO");
  assert.equal(redshirt.yearsLeft, 3);
  assert.equal(signee.board, "roster");
  assert.equal(signee.yearsLeft, 4);
  assert.equal(playersOn(result.store, "hs")[0].name, "Still recruiting");
  assert.equal(playersOn(result.store, "commit").length, 0);
  assert.equal(roster.some((player) => player.name === "Senior"), false);
});
