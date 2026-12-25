"use client";

import { useEffect, useState } from "react";
import { CbbQuadButtons, useOpenCbbTeam } from "@/components/CbbTeamResume";
import { TeamLogo } from "@/components/TeamLogo";
import { fieldResultsForTeam, spotLabel, type FieldAssignment } from "@/lib/cbb-bracket";
import {
  formatRank,
  formatRankAdvantage,
  formatRecord,
  overallAverage,
  predictiveAverage,
  rankAdvantage,
  resumeAverage,
} from "@/lib/cbb-metrics";
import { compareColumnColors } from "@/lib/team-colors";
import type {
  CbbFieldResult,
  CbbPlayedGame,
  CbbTeam,
  CbbTeamMetrics,
  CbbTeamSpot,
} from "@/lib/cbb-types";

type Props = {
  left: CbbTeam;
  right: CbbTeam;
  leftMetrics: CbbTeamMetrics;
  rightMetrics: CbbTeamMetrics;
  leftRole: string;
  rightRole: string;
  leftSpot: CbbTeamSpot;
  rightSpot: CbbTeamSpot;
  assignment: FieldAssignment;
  teamsById: Map<string, CbbTeam>;
  onPickLeft: () => void;
  onPickRight: () => void;
};

type MetricRow = {
  key: string;
  label: string;
  left: number | null;
  right: number | null;
  avg?: boolean;
};

function sideClass(self: number | null, other: number | null): string {
  const advantage = rankAdvantage(self, other);
  if (advantage == null || Math.abs(advantage) < 0.05) return "";
  return advantage > 0 ? " better" : " worse";
}

function ResumeFieldList({
  results,
  teamsById,
}: {
  results: CbbFieldResult[];
  teamsById: Map<string, CbbTeam>;
}) {
  const wins = results.filter((row) => row.result === "W").length;
  const losses = results.length - wins;
  return (
    <div className="cbb-resume-field">
      <p>vs field · {wins}-{losses}</p>
      {results.length ? (
        <ol>
          {results.map((row) => {
            const opponent = teamsById.get(row.opponentId);
            if (!opponent) return null;
            return (
              <li key={row.opponentId} className={row.result === "W" ? "win" : "loss"}>
                <em>{row.result}</em>
                <span>{row.seed}</span>
                <TeamLogo team={opponent} />
                <strong>
                  {opponent.shortName}
                  {row.playIn ? " PI" : ""}
                </strong>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="cbb-resume-empty">No field games yet</p>
      )}
    </div>
  );
}

export function CbbCompareCard({
  left,
  right,
  leftMetrics,
  rightMetrics,
  leftRole,
  rightRole,
  leftSpot,
  rightSpot,
  assignment,
  teamsById,
  onPickLeft,
  onPickRight,
}: Props) {
  const onOpenTeam = useOpenCbbTeam();
  const [games, setGames] = useState<CbbPlayedGame[]>([]);
  const leftColors = compareColumnColors(left.color, left.alternateColor);
  const rightColors = compareColumnColors(right.color, right.alternateColor);
  const leftOverall = overallAverage(leftMetrics);
  const rightOverall = overallAverage(rightMetrics);
  const leftAdv = rankAdvantage(leftOverall, rightOverall);
  const betterSide =
    leftAdv == null || Math.abs(leftAdv) < 0.05 ? null : leftAdv > 0 ? "left" : "right";
  const badgeColors = betterSide === "left" ? leftColors : betterSide === "right" ? rightColors : null;
  const badgeText = formatRankAdvantage(leftAdv == null ? null : Math.abs(leftAdv) < 0.05 ? 0 : Math.abs(leftAdv));
  const leftResume = fieldResultsForTeam(left.id, games, assignment);
  const rightResume = fieldResultsForTeam(right.id, games, assignment);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/cbb/schedule?ids=${encodeURIComponent(`${left.id},${right.id}`)}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => res.json() as Promise<{ games?: CbbPlayedGame[] }>)
      .then((json) => setGames(json.games ?? []))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setGames([]);
      });
    return () => controller.abort();
  }, [left.id, right.id]);

  const rows: MetricRow[] = [
    { key: "overall", label: "Overall", left: leftOverall, right: rightOverall, avg: true },
    { key: "net", label: "NET", left: leftMetrics.net, right: rightMetrics.net },
    { key: "resume", label: "Resume", left: resumeAverage(leftMetrics), right: resumeAverage(rightMetrics), avg: true },
    { key: "sor", label: "SOR", left: leftMetrics.sor, right: rightMetrics.sor },
    { key: "kpi", label: "KPI", left: leftMetrics.kpi, right: rightMetrics.kpi },
    { key: "wab", label: "WAB", left: leftMetrics.wab, right: rightMetrics.wab },
    {
      key: "pred",
      label: "Predictive",
      left: predictiveAverage(leftMetrics),
      right: predictiveAverage(rightMetrics),
      avg: true,
    },
    { key: "kenpom", label: "KenPom", left: leftMetrics.kenpom, right: rightMetrics.kenpom },
    { key: "bpi", label: "BPI", left: leftMetrics.bpi, right: rightMetrics.bpi },
    { key: "torvik", label: "Torvik", left: leftMetrics.torvik, right: rightMetrics.torvik },
  ];

  return (
    <div className="cbb-compare-board">
      <div className="cbb-compare-col left" style={leftColors} onClick={onPickLeft}>
        <header className="cbb-compare-head">
          <p className="cbb-compare-role">{leftRole}</p>
          <p
            className="cbb-compare-seedline"
            aria-label={
              leftSpot.band === "out" ? spotLabel(leftSpot) : `${spotLabel(leftSpot)}, rank ${leftSpot.rank}`
            }
          >
            <span className="cbb-compare-seed">{leftSpot.seed != null ? `${leftSpot.seed}` : "—"}</span>
            <span className="cbb-compare-seed-meta">
              <strong>{spotLabel(leftSpot)}</strong>
              {leftSpot.band !== "out" ? <em>#{leftSpot.rank}</em> : null}
            </span>
          </p>
          <button
            type="button"
            className="cbb-compare-open"
            onClick={(event) => {
              event.stopPropagation();
              onOpenTeam?.(left.id);
            }}
            aria-label={`${left.shortName} resume`}
          >
            <TeamLogo team={left} className="lg" onFill={leftColors.background} />
            <strong>{left.shortName}</strong>
          </button>
          <p>{formatRecord(left.wins, left.losses)}</p>
          <ResumeFieldList results={leftResume} teamsById={teamsById} />
        </header>
        <span className="cbb-compare-val-spacer" aria-hidden>
          &nbsp;
        </span>
        {rows.map((row) => (
          <span
            key={row.key}
            className={`cbb-compare-val${row.avg ? " avg" : ""}${sideClass(row.left, row.right)}`}
          >
            {formatRank(row.left, row.avg ? 1 : 0)}
          </span>
        ))}
        <CbbQuadButtons metrics={leftMetrics} teamName={left.shortName} onSelect={(quad) => onOpenTeam?.(left.id, quad)} />
      </div>

      <div className="cbb-compare-mid">
        <div
          className={`cbb-compare-mid-head${betterSide ? ` toward-${betterSide}` : ""}`}
          role="img"
          aria-label={
            betterSide === "left"
              ? `${left.shortName} leads by ${badgeText}`
              : betterSide === "right"
                ? `${right.shortName} leads by ${badgeText}`
                : "Overall ranks are even"
          }
        >
          {betterSide === "left" ? (
            <span className="cbb-compare-arrow" aria-hidden>
              ⬅
            </span>
          ) : null}
          <span className="cbb-compare-gap" style={badgeColors ?? undefined}>
            {badgeText}
          </span>
          {betterSide === "right" ? (
            <span className="cbb-compare-arrow" aria-hidden>
              ➡
            </span>
          ) : null}
        </div>
        {rows.map((row) => (
          <span key={row.key} className={`cbb-compare-label${row.avg ? " avg" : ""}`}>
            {row.label}
          </span>
        ))}
        <div className="cbb-compare-mid-spacer" />
      </div>

      <div className="cbb-compare-col right" style={rightColors} onClick={onPickRight}>
        <header className="cbb-compare-head">
          <p className="cbb-compare-role">{rightRole}</p>
          <p
            className="cbb-compare-seedline"
            aria-label={
              rightSpot.band === "out" ? spotLabel(rightSpot) : `${spotLabel(rightSpot)}, rank ${rightSpot.rank}`
            }
          >
            <span className="cbb-compare-seed">{rightSpot.seed != null ? `${rightSpot.seed}` : "—"}</span>
            <span className="cbb-compare-seed-meta">
              <strong>{spotLabel(rightSpot)}</strong>
              {rightSpot.band !== "out" ? <em>#{rightSpot.rank}</em> : null}
            </span>
          </p>
          <button
            type="button"
            className="cbb-compare-open"
            onClick={(event) => {
              event.stopPropagation();
              onOpenTeam?.(right.id);
            }}
            aria-label={`${right.shortName} resume`}
          >
            <TeamLogo team={right} className="lg" onFill={rightColors.background} />
            <strong>{right.shortName}</strong>
          </button>
          <p>{formatRecord(right.wins, right.losses)}</p>
          <ResumeFieldList results={rightResume} teamsById={teamsById} />
        </header>
        <span className="cbb-compare-val-spacer" aria-hidden>
          &nbsp;
        </span>
        {rows.map((row) => (
          <span
            key={row.key}
            className={`cbb-compare-val${row.avg ? " avg" : ""}${sideClass(row.right, row.left)}`}
          >
            {formatRank(row.right, row.avg ? 1 : 0)}
          </span>
        ))}
        <CbbQuadButtons
          metrics={rightMetrics}
          teamName={right.shortName}
          onSelect={(quad) => onOpenTeam?.(right.id, quad)}
        />
      </div>
    </div>
  );
}
