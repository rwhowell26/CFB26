import assert from "node:assert/strict";
import { test } from "node:test";
import { buildTeamNameIndex, lookupTeamByName, normalizeTeamName } from "./cbb-names";

test("normalizes common college basketball aliases", () => {
  assert.equal(normalizeTeamName("UConn"), "connecticut");
  assert.equal(normalizeTeamName("Connecticut"), "connecticut");
  assert.equal(normalizeTeamName("Miami FL"), normalizeTeamName("Miami (FL)"));
  assert.equal(normalizeTeamName("St. Mary's"), "saint marys");
  assert.equal(normalizeTeamName("Saint-Marys-College"), "saint marys");
  assert.equal(normalizeTeamName("Texas A&M"), "texas am");
  assert.equal(normalizeTeamName("Texas-AM"), "texas am");
  assert.equal(normalizeTeamName("St. John's"), normalizeTeamName("Saint-Johns"));
  assert.equal(normalizeTeamName("Boston U"), normalizeTeamName("Boston-University"));
});

test("looks up ESPN teams from KenPom-style names", () => {
  const teams = [
    {
      id: "41",
      name: "UConn Huskies",
      shortName: "UConn",
      abbreviation: "CONN",
    },
    {
      id: "2390",
      name: "Miami Hurricanes",
      shortName: "Miami",
      abbreviation: "MIA",
    },
  ];
  const index = buildTeamNameIndex(teams);
  assert.equal(lookupTeamByName("Connecticut", index)?.id, "41");
  assert.equal(lookupTeamByName("UConn", index)?.id, "41");
  assert.equal(lookupTeamByName("Miami FL", index)?.id, "2390");
});

test("maps NCAA.com school names onto ESPN teams", () => {
  const teams = [
    { id: "30", name: "USC Trojans", shortName: "USC", abbreviation: "USC" },
    { id: "2599", name: "St. John's Red Storm", shortName: "St John's", abbreviation: "SJU" },
    { id: "2608", name: "Saint Mary's Gaels", shortName: "Saint Mary's", abbreviation: "SMC" },
    { id: "41", name: "UConn Huskies", shortName: "UConn", abbreviation: "CONN" },
    { id: "23", name: "San José State Spartans", shortName: "San José St", abbreviation: "SJSU" },
    { id: "349", name: "Army Black Knights", shortName: "Army", abbreviation: "ARMY" },
    { id: "2320", name: "Lamar Cardinals", shortName: "Lamar", abbreviation: "LAM" },
  ];
  const index = buildTeamNameIndex(teams);
  assert.equal(lookupTeamByName("Southern California", index)?.id, "30");
  assert.equal(lookupTeamByName("St. John's (NY)", index)?.id, "2599");
  assert.equal(lookupTeamByName("Saint Mary's (CA)", index)?.id, "2608");
  assert.equal(lookupTeamByName("UConn", index)?.id, "41");
  assert.equal(lookupTeamByName("San Jose St.", index)?.id, "23");
  assert.equal(lookupTeamByName("Army West Point", index)?.id, "349");
  assert.equal(lookupTeamByName("Lamar University", index)?.id, "2320");
});

test("does not map North Carolina Central onto North Carolina", () => {
  const teams = [
    { id: "153", name: "North Carolina Tar Heels", shortName: "North Carolina", abbreviation: "UNC" },
    { id: "2428", name: "North Carolina Central Eagles", shortName: "NC Central", abbreviation: "NCCU" },
  ];
  const index = buildTeamNameIndex(teams);
  assert.equal(lookupTeamByName("North Carolina", index)?.id, "153");
  assert.equal(lookupTeamByName("North Carolina Central", index)?.id, "2428");
  assert.equal(lookupTeamByName("NC Central", index)?.id, "2428");
});

test("does not collapse State schools onto the school without State", () => {
  const teams = [
    { id: "21", name: "San Diego State Aztecs", shortName: "San Diego St", abbreviation: "SDSU" },
    { id: "301", name: "San Diego Toreros", shortName: "San Diego", abbreviation: "USD" },
    { id: "152", name: "NC State Wolfpack", shortName: "NC State", abbreviation: "NCST" },
    { id: "153", name: "North Carolina Tar Heels", shortName: "North Carolina", abbreviation: "UNC" },
    { id: "167", name: "New Mexico Lobos", shortName: "New Mexico", abbreviation: "UNM" },
    { id: "166", name: "New Mexico State Aggies", shortName: "New Mexico St", abbreviation: "NMSU" },
  ];
  const index = buildTeamNameIndex(teams);
  assert.equal(lookupTeamByName("San Diego St.", index)?.id, "21");
  assert.equal(lookupTeamByName("San Diego", index)?.id, "301");
  assert.equal(lookupTeamByName("NC State", index)?.id, "152");
  assert.equal(lookupTeamByName("North Carolina", index)?.id, "153");
  assert.equal(lookupTeamByName("New Mexico", index)?.id, "167");
  assert.equal(lookupTeamByName("New Mexico St.", index)?.id, "166");
});

test("maps KenPom and Warren Nolan slugs onto ESPN short names", () => {
  const teams = [
    { id: "245", name: "Texas A&M Aggies", shortName: "Texas A&M", abbreviation: "TA&M" },
    { id: "2599", name: "St. John's Red Storm", shortName: "St John's", abbreviation: "SJU" },
    { id: "104", name: "Boston University Terriers", shortName: "Boston U", abbreviation: "BU" },
    { id: "2608", name: "Saint Mary's Gaels", shortName: "Saint Mary's", abbreviation: "SMC" },
  ];
  const index = buildTeamNameIndex(teams);
  assert.equal(lookupTeamByName("Texas-AM", index)?.id, "245");
  assert.equal(lookupTeamByName("Saint-Johns", index)?.id, "2599");
  assert.equal(lookupTeamByName("Boston-University", index)?.id, "104");
  assert.equal(lookupTeamByName("Saint-Marys-College", index)?.id, "2608");
});
