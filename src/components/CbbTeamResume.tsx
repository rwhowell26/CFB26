"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { TeamLogo } from "@/components/TeamLogo";
import { shortCbbConference } from "@/lib/cbb-conferences";
import {
  gamesForCbbTeam,
  gamesForQuad,
  locLabel,
  type CbbTeamGameView,
} from "@/lib/cbb-games";
import {
  formatQuad,
  formatRank,
  formatRecord,
  overallAverage,
  predictiveAverage,
  resumeAverage,
} from "@/lib/cbb-metrics";
import type { CbbPlayedGame, CbbQuad, CbbTeam, CbbTeamMetrics } from "@/lib/cbb-types";

export type OpenCbbTeam = (teamId: string, quad?: CbbQuad) => void;

const CbbTeamClickContext = createContext<OpenCbbTeam | null>(null);

export function CbbTeamClickProvider({
  onOpenTeam,
  children,
}: {
  onOpenTeam: OpenCbbTeam;
  children: ReactNode;
}) {
  return <CbbTeamClickContext.Provider value={onOpenTeam}>{children}</CbbTeamClickContext.Provider>;
}

export function useOpenCbbTeam(): OpenCbbTeam | null {
  return useContext(CbbTeamClickContext);
}

const QUADS: CbbQuad[] = [1, 2, 3, 4];

function quadRecord(metrics: CbbTeamMetrics, quad: CbbQuad) {
  if (quad === 1) return metrics.quad1;
  if (quad === 2) return metrics.quad2;
  if (quad === 3) return metrics.quad3;
  return metrics.quad4;
}

export function CbbQuadButtons({
  metrics,
  selected,
  onSelect,
  teamName,
}: {
  metrics: CbbTeamMetrics;
  selected?: CbbQuad | null;
  onSelect: (quad: CbbQuad) => void;
  teamName?: string;
}) {
  return (
    <div className="cbb-quads" onClick={(event) => event.stopPropagation()}>
      {QUADS.map((quad) => (
        <button
          key={quad}
          type="button"
          className={`cbb-quad-btn${selected === quad ? " is-selected" : ""}`}
          onClick={(event) => {
            event.stopPropagation();
            onSelect(quad);
          }}
          aria-pressed={selected === quad}
          aria-label={`${teamName ? `${teamName} ` : ""}Q${quad} ${formatQuad(quadRecord(metrics, quad))}`}
        >
          Q{quad} {formatQuad(quadRecord(metrics, quad))}
        </button>
      ))}
    </div>
  );
}

function formatGameDate(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "America/Chicago",
  });
}

function GameRow({ row }: { row: CbbTeamGameView }) {
  const final = row.status === "final" && row.result;
  return (
    <li className={`cbb-resume-game${final ? ` result-${row.result?.toLowerCase()}` : " is-upcoming"}`}>
      <span className="cbb-resume-date">{formatGameDate(row.date)}</span>
      <span className="cbb-resume-loc">{locLabel(row.location)}</span>
      <span className="cbb-resume-opp">
        {row.opponentNet != null ? `#${row.opponentNet} ` : ""}
        {row.opponentName}
      </span>
      <span className="cbb-resume-quad">{row.quad != null ? `Q${row.quad}` : ""}</span>
      <span className="cbb-resume-score">
        {final
          ? `${row.result}${
              row.teamScore != null && row.opponentScore != null
                ? ` ${row.teamScore}-${row.opponentScore}`
                : ""
            }`
          : ""}
      </span>
    </li>
  );
}

type ResumeProps = {
  team: CbbTeam;
  metrics: CbbTeamMetrics;
  teamsById: Map<string, CbbTeam>;
  metricsById: Map<string, CbbTeamMetrics>;
  selectedQuad?: CbbQuad | null;
  onSelectQuad: (quad: CbbQuad | null) => void;
  onClose: () => void;
};

export function CbbTeamResume({
  team,
  metrics,
  teamsById,
  metricsById,
  selectedQuad = null,
  onSelectQuad,
  onClose,
}: ResumeProps) {
  const [games, setGames] = useState<CbbPlayedGame[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/cbb/schedule?ids=${encodeURIComponent(team.id)}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => res.json() as Promise<{ games?: CbbPlayedGame[] }>)
      .then((json) => {
        if (!controller.signal.aborted) setGames(json.games ?? []);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (!controller.signal.aborted) setGames([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [team.id]);

  const schedule = useMemo(
    () => gamesForCbbTeam(team.id, games, teamsById, metricsById),
    [team.id, games, teamsById, metricsById],
  );
  const listed = selectedQuad ? gamesForQuad(schedule, selectedQuad) : schedule;
  const official = selectedQuad
    ? formatQuad(quadRecord(metrics, selectedQuad))
    : formatRecord(team.wins, team.losses);

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal-card cbb-resume-card"
        role="dialog"
        aria-modal="true"
        aria-label={`${team.name} resume`}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="modal-header">
          <div className="resume-title">
            <TeamLogo team={team} className="lg" />
            <div>
              <p className="eyebrow">Team resume</p>
              <h2>{team.name}</h2>
              <p>
                {formatRecord(team.wins, team.losses)} · {shortCbbConference(team.conference)}
                {metrics.net != null ? ` · NET #${metrics.net}` : ""}
                {overallAverage(metrics) != null
                  ? ` · Overall ${formatRank(overallAverage(metrics), 1)}`
                  : ""}
              </p>
            </div>
          </div>
          <button type="button" className="ghost-btn" onClick={onClose}>
            Close
          </button>
        </header>

        <div className="cbb-resume-metrics">
          <span>Resume {formatRank(resumeAverage(metrics), 1)}</span>
          <span>Predictive {formatRank(predictiveAverage(metrics), 1)}</span>
          <span>SOR {formatRank(metrics.sor)}</span>
          <span>KPI {formatRank(metrics.kpi)}</span>
          <span>WAB {formatRank(metrics.wab)}</span>
          <span>KenPom {formatRank(metrics.kenpom)}</span>
          <span>BPI {formatRank(metrics.bpi)}</span>
          <span>Torvik {formatRank(metrics.torvik)}</span>
        </div>

        <CbbQuadButtons
          metrics={metrics}
          selected={selectedQuad}
          teamName={team.shortName}
          onSelect={(next) => onSelectQuad(selectedQuad === next ? null : next)}
        />

        <p className="cbb-resume-filter">
          {selectedQuad ? `Quadrant ${selectedQuad} · ${official}` : `Full schedule · ${official}`}
        </p>

        {loading ? (
          <p className="cbb-resume-empty">Loading games…</p>
        ) : listed.length ? (
          <ul className="cbb-resume-games">
            {listed.map((row) => (
              <GameRow key={row.gameId} row={row} />
            ))}
          </ul>
        ) : (
          <p className="cbb-resume-empty">
            {selectedQuad
              ? `No Q${selectedQuad} games matched from the current NET sheet.`
              : "No games loaded for this team."}
          </p>
        )}
      </div>
    </div>
  );
}
