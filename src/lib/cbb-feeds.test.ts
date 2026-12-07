import assert from "node:assert/strict";
import { test } from "node:test";
import {
  barttorvikRankColumns,
  parseKenPomRanks,
  parseNcaaNetRankings,
  parseNcaaWabRankings,
  parseQuadRecord,
  parseTorvikRanks,
  parseWarrenNolanCompareRanks,
  ranksFromHigherBetter,
} from "./cbb-feeds";
import { buildTeamNameIndex } from "./cbb-names";
import type { CbbTeam } from "./cbb-types";

function team(id: string, name: string): CbbTeam {
  return {
    id,
    name,
    shortName: name,
    abbreviation: name.slice(0, 3).toUpperCase(),
    conference: "ACC",
    logo: null,
    color: null,
    alternateColor: null,
    wins: 1,
    losses: 0,
  };
}

test("KenPom markdown stores the published rank, not AdjEM", () => {
  const index = buildTeamNameIndex([team("150", "Duke")]);
  const text = "| 1 | [Duke](https://kenpom.com/team.php?team=Duke) | [ACC](https://kenpom.com/conf.php?c=ACC) | 2-0 | +34.26 |";
  const ranks = parseKenPomRanks(text, index);
  assert.equal(ranks.get("150"), 1);
});

test("Barttorvik CSV uses the rank and WAB Rk columns", () => {
  const header = "rank,team,conf,record,adjoe,oe Rank,adjde,de Rank,barthag,rank,WAB,WAB Rk".split(",");
  assert.deepEqual(barttorvikRankColumns(header), { rank: 0, wabRk: 11 });
  const index = buildTeamNameIndex([team("150", "Duke")]);
  const csv = `${header.join(",")}
1,Duke,ACC,2-0,120.7,4,90.6,1,0.96,1,0.06,99`;
  const parsed = parseTorvikRanks(csv, index);
  assert.equal(parsed.torvik.get("150"), 1);
  assert.equal(parsed.wab.get("150"), 99);
});

test("NCAA NET table stores official rank and quadrant records", () => {
  const index = buildTeamNameIndex([
    team("356", "Illinois"),
    team("248", "Houston"),
    team("30", "USC"),
  ]);
  const html = `
    <table class="sticky">
      <thead><tr><th>Rank</th><th>School</th><th>Record</th><th>Conf</th><th>Road</th><th>Neutral</th><th>Home</th><th>Non-Div I</th><th>Prev</th><th>Quad 1</th><th>Quad 2</th><th>Quad 3</th><th>Quad 4</th></tr></thead>
      <tbody>
        <tr><td>1</td><td>Illinois</td><td>8-1</td><td>Big Ten</td><td>1-1</td><td>0-0</td><td>7-0</td><td>0-0</td><td></td><td>2-1</td><td>0-0</td><td>2-0</td><td>4-0</td></tr>
        <tr><td>2</td><td>Houston</td><td>10-0</td><td>Big 12</td><td>0-0</td><td>4-0</td><td>6-0</td><td>0-0</td><td></td><td>3-0</td><td>2-0</td><td>1-0</td><td>4-0</td></tr>
        <tr><td>9</td><td>Southern California</td><td>9-1</td><td>Big Ten</td><td>2-0</td><td>2-1</td><td>5-0</td><td>0-0</td><td></td><td>4-1</td><td>0-0</td><td>1-0</td><td>4-0</td></tr>
      </tbody>
    </table>`;
  const parsed = parseNcaaNetRankings(html, index);
  assert.equal(parsed.net.get("356"), 1);
  assert.equal(parsed.net.get("248"), 2);
  assert.equal(parsed.net.get("30"), 9);
  assert.deepEqual(parsed.quads.get("356")?.quad1, { wins: 2, losses: 1 });
  assert.deepEqual(parsed.quads.get("248")?.quad2, { wins: 2, losses: 0 });
});

test("NCAA WAB table uses the published rank, not the WAB value", () => {
  const index = buildTeamNameIndex([team("248", "Houston"), team("238", "Vanderbilt")]);
  const html = `
    <table class="sticky">
      <thead><tr><th>Rank</th><th>School</th><th>Conf</th><th>WAB</th></tr></thead>
      <tbody>
        <tr><td>1</td><td>Houston</td><td>Big 12</td><td>3.50</td></tr>
        <tr><td>2</td><td>Vanderbilt</td><td>SEC</td><td>2.82</td></tr>
      </tbody>
    </table>`;
  const ranks = parseNcaaWabRankings(html, index);
  assert.equal(ranks.get("248"), 1);
  assert.equal(ranks.get("238"), 2);
});

test("Warren Nolan compare table reads KPI, NET, and WAB from header columns", () => {
  const index = buildTeamNameIndex([team("356", "Illinois"), team("248", "Houston")]);
  const html = `
    <table>
      <thead>
        <tr>
          <th>Team</th><th>Record</th><th>NET</th><th>ELO</th><th>KPI</th><th>SOR</th><th>WAB</th>
          <th>Average<br>Rank</th><th>BPI</th><th>POM</th><th>T-Rank</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><a href="/basketball/2027/schedule/Illinois">Illinois</a></td>
          <td>8-1</td><td>1</td><td>3</td><td>13</td><td>4</td><td>15</td><td>7.2</td><td>1</td><td>2</td><td>2</td>
        </tr>
        <tr>
          <td><a href="/basketball/2027/schedule/Houston">Houston</a></td>
          <td>10-0</td><td>2</td><td>1</td><td>1</td><td>1</td><td>1</td><td>1.2</td><td>2</td><td>1</td><td>1</td>
        </tr>
      </tbody>
    </table>`;
  const parsed = parseWarrenNolanCompareRanks(html, index);
  assert.equal(parsed.net.get("356"), 1);
  assert.equal(parsed.kpi.get("356"), 13);
  assert.equal(parsed.wab.get("356"), 15);
  assert.equal(parsed.kpi.get("248"), 1);
  assert.equal(parsed.wab.get("248"), 1);
});

test("quad records parse wins-losses and ignore blanks", () => {
  assert.deepEqual(parseQuadRecord("2-1"), { wins: 2, losses: 1 });
  assert.equal(parseQuadRecord(""), null);
  assert.equal(parseQuadRecord("—"), null);
});

test("ranksFromHigherBetter maps the best score to 1", () => {
  const ranks = ranksFromHigherBetter(
    new Map([
      ["a", 12],
      ["b", 40],
      ["c", 5],
    ]),
  );
  assert.equal(ranks.get("b"), 1);
  assert.equal(ranks.get("a"), 2);
  assert.equal(ranks.get("c"), 3);
});
