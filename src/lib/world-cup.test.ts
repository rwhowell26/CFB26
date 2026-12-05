import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FIFA_FEDERATIONS,
  INTERCONTINENTAL_PLAYOFF_SPOTS,
  INTERCONTINENTAL_PLAYOFF_TEAMS,
  WORLD_CUP_FIELD_SIZE,
  allocationTotals,
  federationById,
  qualifyingSlots,
} from "./world-cup";

test("48-team field is 46 direct berths plus 2 play-off spots", () => {
  const totals = allocationTotals();
  assert.equal(WORLD_CUP_FIELD_SIZE, 48);
  assert.equal(totals.direct, 46);
  assert.equal(totals.playoffWorldCupSpots, INTERCONTINENTAL_PLAYOFF_SPOTS);
  assert.equal(totals.direct + totals.playoffWorldCupSpots, WORLD_CUP_FIELD_SIZE);
});

test("uses the FIFA Council 2017 48-team split", () => {
  assert.deepEqual(
    FIFA_FEDERATIONS.map((federation) => [federation.id, federation.directSlots, federation.playoffTeams]),
    [
      ["uefa", 16, 0],
      ["caf", 9, 1],
      ["afc", 8, 1],
      ["conmebol", 6, 1],
      ["concacaf", 6, 1],
      ["ofc", 1, 1],
    ],
  );
});

test("six hosts come from their confederation quotas", () => {
  const totals = allocationTotals();
  assert.equal(totals.hosts, 6);
  assert.equal(totals.openDirect, 40);
  assert.deepEqual(
    federationById("uefa").hosts.map((host) => host.name),
    ["Spain", "Portugal"],
  );
  assert.deepEqual(
    federationById("caf").hosts.map((host) => host.name),
    ["Morocco"],
  );
  assert.deepEqual(
    federationById("conmebol").hosts.map((host) => host.name),
    ["Uruguay", "Argentina", "Paraguay"],
  );
  for (const federation of FIFA_FEDERATIONS) {
    assert.ok(federation.hosts.length <= federation.directSlots);
  }
});

test("UEFA has no intercontinental play-off path; five others do", () => {
  const totals = allocationTotals();
  assert.equal(federationById("uefa").playoffTeams, 0);
  assert.equal(totals.playoffPaths, 5);
  assert.equal(totals.playoffField, INTERCONTINENTAL_PLAYOFF_TEAMS);
  assert.equal(totals.playoffHostExtra, 1);
});

test("qualifying slots fill hosts first and mark the play-off clearly", () => {
  const uefa = qualifyingSlots(federationById("uefa"));
  assert.equal(uefa.length, 16);
  assert.equal(uefa[0]?.kind, "host");
  assert.equal(uefa[0]?.label, "Spain");
  assert.equal(uefa[1]?.label, "Portugal");
  assert.equal(uefa[2]?.kind, "open");
  assert.ok(uefa.every((slot) => slot.kind !== "playoff"));

  const caf = qualifyingSlots(federationById("caf"));
  assert.equal(caf.length, 10);
  assert.equal(caf[0]?.label, "Morocco");
  assert.equal(caf[0]?.sublabel, "Host");
  const playoff = caf.at(-1);
  assert.equal(playoff?.kind, "playoff");
  assert.equal(playoff?.label, "Play-off");
  assert.equal(playoff?.sublabel, "Intercontinental");

  const conmebol = qualifyingSlots(federationById("conmebol"));
  assert.equal(conmebol.filter((slot) => slot.kind === "host").length, 3);
  assert.equal(conmebol[0]?.sublabel, "Centenary");
  assert.equal(conmebol.filter((slot) => slot.kind === "open").length, 3);
  assert.equal(conmebol.at(-1)?.kind, "playoff");
});
