"use client";

import { useEffect, useMemo, useState } from "react";
import { TeamLogo } from "@/components/TeamLogo";
import { assignField, bestTeamByConference } from "@/lib/cbb-bracket";
import {
  applyContentionMove,
  applyContentionMoves,
  compareAverage,
  contentionCandidates,
  contentionMoves,
  contentionRosterIds,
  fieldReasonLabel,
  groupContentionByConference,
  withCandidateReasons,
  type ContentionCandidate,
  type ContentionMove,
  type ContentionReason,
} from "@/lib/cbb-contention";
import { shortCbbConference } from "@/lib/cbb-conferences";
import { formatLastResult, lastPlayedGame } from "@/lib/cbb-games";
import { formatRank, formatRecord, overallAverage } from "@/lib/cbb-metrics";
import { CONTENTION_WITHIN } from "@/lib/cbb-season";
import type { CbbPlayedGame, CbbSnapshot, CbbTeam, CbbTeamMetrics } from "@/lib/cbb-types";

type Props = {
  teams: CbbTeam[];
  metrics: Map<string, CbbTeamMetrics>;
  snapshot: CbbSnapshot | null;
  conferences: string[];
  approvedIds: string[] | null;
  eliminatedIds?: string[];
  onApprovedIds: (ids: string[]) => void;
};

const REASON_LABEL: Record<ContentionReason, string> = {
  field: "Field",
  "first-four-out": "First 4 Out",
  "next-four-out": "Next 4 Out",
  conference: "Conference",
};

function reasonLabel(
  row: Pick<ContentionCandidate, "teamId" | "reasons" | "conferenceGap">,
  reason: ContentionReason,
  assignment: ReturnType<typeof assignField> | null,
  rankedIds: string[],
): string {
  if (reason === "field") return fieldReasonLabel(row.teamId, assignment, rankedIds);
  if (reason !== "conference") return REASON_LABEL[reason];
  if (row.conferenceGap == null) return "Conference";
  if (row.conferenceGap <= 0.05) return "Conf. leader";
  return `Conf. +${formatRank(row.conferenceGap, 1)}`;
}

function MoveCard({
  team,
  move,
  candidate,
  metrics,
  lastResult,
  assignment,
  rankedIds,
  onApprove,
}: {
  team: CbbTeam;
  move: ContentionMove;
  candidate?: ContentionCandidate;
  metrics: Map<string, CbbTeamMetrics>;
  lastResult: string | null;
  assignment: ReturnType<typeof assignField> | null;
  rankedIds: string[];
  onApprove: () => void;
}) {
  const reasons = (candidate?.reasons.length ? candidate.reasons : move.reasons).map((reason) =>
    reasonLabel(
      { teamId: move.teamId, reasons: candidate?.reasons ?? move.reasons, conferenceGap: candidate?.conferenceGap ?? null },
      reason,
      assignment,
      rankedIds,
    ),
  );
  return (
    <li className={`cbb-cont-move is-${move.kind}`}>
      <TeamLogo team={team} />
      <span className="cbb-cont-move-body">
        <strong>
          {team.shortName}
          {lastResult ? (
            <span className={`cbb-last-result${lastResult.startsWith("W") ? " is-win" : " is-loss"}`}>
              {lastResult}
            </span>
          ) : null}
        </strong>
        <em>
          {shortCbbConference(team.conference)} · {formatRecord(team.wins, team.losses)} ·{" "}
          {formatRank(overallAverage(metrics.get(team.id)), 1)}
          {reasons.length ? ` · ${reasons.join(" · ")}` : ""}
        </em>
      </span>
      <button type="button" className={move.kind === "add" ? "primary-btn" : "ghost-btn"} onClick={onApprove}>
        {move.kind === "add" ? "Add" : "Drop"}
      </button>
    </li>
  );
}

export function ContentionTab({
  teams,
  metrics,
  snapshot,
  conferences,
  approvedIds,
  eliminatedIds = [],
  onApprovedIds,
}: Props) {
  const teamsById = useMemo(() => new Map(teams.map((team) => [team.id, team])), [teams]);
  const assignment = useMemo(() => {
    if (!snapshot) return null;
    return assignField(
      snapshot.sCurve,
      teamsById,
      conferences,
      bestTeamByConference(teams, teamsById, metrics),
    );
  }, [snapshot, teamsById, conferences, teams, metrics]);
  const rankedIds = snapshot?.sCurve ?? [];
  const candidates = useMemo(
    () => contentionCandidates(teams, metrics, snapshot, undefined, eliminatedIds),
    [teams, metrics, snapshot, eliminatedIds],
  );
  const candidateIds = useMemo(() => candidates.map((row) => row.teamId), [candidates]);
  const candidateKey = candidateIds.join(",");

  useEffect(() => {
    if (approvedIds != null || !candidateIds.length) return;
    onApprovedIds(candidateIds);
  }, [approvedIds, candidateKey, candidateIds, onApprovedIds]);

  const rosterIds = useMemo(
    () => contentionRosterIds(candidateIds, approvedIds, eliminatedIds),
    [candidateIds, approvedIds, eliminatedIds],
  );
  const byCandidate = useMemo(
    () => new Map(candidates.map((row) => [row.teamId, row])),
    [candidates],
  );
  const moves = useMemo(
    () => withCandidateReasons(contentionMoves(candidateIds, approvedIds, eliminatedIds), candidates),
    [candidateIds, approvedIds, eliminatedIds, candidates],
  );
  const roster = useMemo(() => {
    const rows = rosterIds
      .filter((id) => teamsById.has(id))
      .map((id) => {
        const existing = byCandidate.get(id);
        if (existing) return existing;
        return {
          teamId: id,
          reasons: [] as ContentionReason[],
          average: overallAverage(metrics.get(id)),
          conferenceGap: null,
          conferenceLeaderId: null,
        };
      });
    return groupContentionByConference(rows, teamsById);
  }, [rosterIds, byCandidate, metrics, teamsById]);
  const rosterCount = useMemo(
    () => roster.reduce((sum, group) => sum + group.rows.length, 0),
    [roster],
  );
  const sortMoves = (list: ContentionMove[]) =>
    [...list].sort((left, right) => {
      const leftTeam = teamsById.get(left.teamId);
      const rightTeam = teamsById.get(right.teamId);
      const conference = shortCbbConference(leftTeam?.conference ?? "").localeCompare(
        shortCbbConference(rightTeam?.conference ?? ""),
      );
      if (conference) return conference;
      const leftRow = byCandidate.get(left.teamId);
      const rightRow = byCandidate.get(right.teamId);
      return (
        compareAverage(leftRow?.average ?? overallAverage(metrics.get(left.teamId)), rightRow?.average ?? overallAverage(metrics.get(right.teamId))) ||
        (leftTeam?.shortName ?? left.teamId).localeCompare(rightTeam?.shortName ?? right.teamId)
      );
    });
  const adds = sortMoves(moves.filter((move) => move.kind === "add"));
  const drops = sortMoves(moves.filter((move) => move.kind === "drop"));
  const dropIds = useMemo(() => new Set(drops.map((move) => move.teamId)), [drops]);
  const moveIds = useMemo(
    () => [...adds, ...drops].map((move) => move.teamId),
    [adds, drops],
  );
  const moveKey = moveIds.join(",");
  const [games, setGames] = useState<CbbPlayedGame[]>([]);

  useEffect(() => {
    const ids = moveKey ? moveKey.split(",") : [];
    if (!ids.length) return;
    const controller = new AbortController();
    fetch(`/api/cbb/schedule?ids=${encodeURIComponent(ids.join(","))}`, {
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
  }, [moveKey]);

  const lastResults = useMemo(() => {
    const map = new Map<string, string>();
    for (const id of moveIds) {
      const game = lastPlayedGame(id, games);
      if (!game) continue;
      map.set(id, formatLastResult(id, game, teamsById));
    }
    return map;
  }, [moveIds, games, teamsById]);

  const approve = (move: ContentionMove) => {
    onApprovedIds(applyContentionMove(approvedIds ?? candidateIds, move));
  };
  const approveKind = (kind: ContentionMove["kind"]) => {
    const batch = moves.filter((move) => move.kind === kind);
    if (!batch.length) return;
    onApprovedIds(applyContentionMoves(approvedIds ?? candidateIds, batch));
  };

  return (
    <div className="cbb-contention">
      <section className="panel cbb-results-bar">
        <header className="panel-header">
          <p className="eyebrow">In Contention</p>
          <h2>{snapshot ? snapshot.label : "No projection yet"}</h2>
          <p>
            Last projection field, First 4 Out, Next 4 Out, and teams within {CONTENTION_WITHIN}{" "}
            of their conference leader when that league is only expected to get an auto bid
            {rosterCount ? ` · ${rosterCount} teams` : ""}
          </p>
        </header>
      </section>

      {adds.length || drops.length ? (
        <section className="panel cbb-cont-queue" aria-label="Approve contention moves">
          <header className="panel-header">
            <p className="eyebrow">Approve moves</p>
            <h2>
              {adds.length} new · {drops.length} eliminated
            </h2>
            <p>Each team stays put until you add or drop it.</p>
          </header>
          {adds.length ? (
            <div className="cbb-cont-batch">
              <div className="cbb-cont-batch-head">
                <h3>New to contention</h3>
                <button type="button" className="ghost-btn" onClick={() => approveKind("add")}>
                  Add all
                </button>
              </div>
              <ol>
                {adds.map((move) => {
                  const team = teamsById.get(move.teamId);
                  if (!team) return null;
                  return (
                    <MoveCard
                      key={`add-${move.teamId}`}
                      team={team}
                      move={move}
                      candidate={byCandidate.get(move.teamId)}
                      metrics={metrics}
                      lastResult={lastResults.get(move.teamId) ?? null}
                      assignment={assignment}
                      rankedIds={rankedIds}
                      onApprove={() => approve(move)}
                    />
                  );
                })}
              </ol>
            </div>
          ) : null}
          {drops.length ? (
            <div className="cbb-cont-batch">
              <div className="cbb-cont-batch-head">
                <h3>Eliminated</h3>
                <button type="button" className="ghost-btn" onClick={() => approveKind("drop")}>
                  Drop all
                </button>
              </div>
              <ol>
                {drops.map((move) => {
                  const team = teamsById.get(move.teamId);
                  if (!team) return null;
                  return (
                    <MoveCard
                      key={`drop-${move.teamId}`}
                      team={team}
                      move={move}
                      candidate={byCandidate.get(move.teamId)}
                      metrics={metrics}
                      lastResult={lastResults.get(move.teamId) ?? null}
                      assignment={assignment}
                      rankedIds={rankedIds}
                      onApprove={() => approve(move)}
                    />
                  );
                })}
              </ol>
            </div>
          ) : null}
        </section>
      ) : null}

      {!snapshot ? (
        <p className="cbb-cont-note">
          Save a Bracketology projection to include the field, First 4 Out, and Next 4 Out. One-bid
          conference teams within {CONTENTION_WITHIN} of their leader are listed either way.
        </p>
      ) : null}

      {roster.length ? (
        <div className="cbb-cont-groups">
          {roster.map((group) => (
            <section key={group.conference || group.label} className="cbb-cont-group">
              <h3>
                {group.label}{" "}
                <em>
                  {group.rows.length} {group.rows.length === 1 ? "team" : "teams"}
                </em>
              </h3>
              <ol className="cbb-scurve cbb-cont-list">
                {group.rows.map((row, index) => {
                  const team = teamsById.get(row.teamId);
                  if (!team) return null;
                  return (
                    <li key={row.teamId}>
                      <div
                        className={`cbb-scurve-row cbb-cont-row${row.reasons.includes("field") ? " at-large" : ""}${
                          row.reasons.includes("first-four-out") || row.reasons.includes("next-four-out")
                            ? " bubble"
                            : ""
                        }${dropIds.has(row.teamId) ? " is-pending-drop" : ""}`}
                      >
                        <span className="cbb-scurve-rank">{index + 1}</span>
                        <TeamLogo team={team} />
                        <strong>{team.shortName}</strong>
                        <span className="cbb-scurve-meta">{formatRecord(team.wins, team.losses)}</span>
                        <span className="cbb-scurve-avg">{formatRank(row.average, 1)}</span>
                        <span className="cbb-cont-reasons">
                          {dropIds.has(row.teamId) ? <em>Pending drop</em> : null}
                          {row.reasons.map((reason) => (
                            <em key={reason}>{reasonLabel(row, reason, assignment, rankedIds)}</em>
                          ))}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>
      ) : (
        <p className="cbb-cont-note">No teams in contention yet.</p>
      )}
    </div>
  );
}
