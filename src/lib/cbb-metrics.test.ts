import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dropUnreleasedRanks,
  emptyMetrics,
  formatRank,
  formatRankAdvantage,
  overallAverage,
  rankAdvantage,
  resumeAverage,
} from "./cbb-metrics";

test("overall average is the mean of present ranks", () => {
  assert.equal(
    overallAverage({
      ...emptyMetrics("a"),
      kenpom: 1,
      bpi: 3,
      torvik: 2,
      sor: 1,
      kpi: 1,
      wab: 4,
    }),
    2,
  );
});

test("unreleased KPI is blanked so last season's ranks do not pull averages", () => {
  const stale = dropUnreleasedRanks(
    {
      ...emptyMetrics("a"),
      sor: 2,
      kpi: 99,
      wab: 4,
      kenpom: 6,
      bpi: 8,
      torvik: 10,
    },
    false,
  );
  assert.equal(stale.kpi, null);
  assert.equal(resumeAverage(stale), 3);
  assert.equal(overallAverage(stale), 6);
});

test("released KPI stays in the sheet", () => {
  const row = dropUnreleasedRanks({ ...emptyMetrics("a"), kpi: 7 }, true);
  assert.equal(row.kpi, 7);
});

test("rank 1 vs rank 2 is a +1 advantage for the first team", () => {
  assert.equal(rankAdvantage(1, 2), 1);
  assert.equal(formatRankAdvantage(1), "+1");
  assert.equal(formatRank(1), "1");
  assert.equal(formatRank(12.4, 1), "12.4");
});
