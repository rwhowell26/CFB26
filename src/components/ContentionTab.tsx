"use client";

import { useEffect, useMemo, useState } from "react";
import { useOpenCbbTeam } from "@/components/CbbTeamResume";
import { TeamLogo } from "@/components/TeamLogo";
import { assignField, bestTeamByConference } from "@/lib/cbb-bracket";
import {
  applyContentionMove,
  applyContentionMoves,
  contentionCandidates,
  contentionListIds,
  contentionMoves,
  contentionRosterIds,
  fieldReasonLabel,
  groupContentionByConference,
  withCandidateReasons,
  type ContentionCandidate,
  type ContentionMove,
  type ContentionReason,
} from "@/lib/cbb-contention";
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

function candidateRow(
  id: string,
  byCandidate: Map<string, ContentionCandidate>,
  metrics: Map<string, CbbTeamMetrics>,
  reasons: ContentionReason[] = [],
): ContentionCandidate {
  const existing = byCandidate.get(id);
  if (existing) return existing;
  return {
    teamId: id,
    reasons,
    average: overallAverage(metrics.get(id)),
    conferenceGap: null,
    conferenceLeaderId: null,
  };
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
  const onOpenTeam = useOpenCbbTeam();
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
  const moveById = useMemo(() => new Map(moves.map((move) => [move.teamId, move])), [moves]);
  const listIds = useMemo(() => contentionListIds(rosterIds, moves), [rosterIds, moves]);
  const roster = useMemo(() => {
    const rows = listIds
      .filter((id) => teamsById.has(id))
      .map((id) => candidateRow(id, byCandidate, metrics, moveById.get(id)?.reasons));
    return groupContentionByConference(rows, teamsById);
  }, [listIds, byCandidate, metrics, teamsById, moveById]);
  const rosterCount = useMemo(
    () => rosterIds.reduce((sum, id) => sum + (teamsById.has(id) ? 1 : 0), 0),
    [rosterIds, teamsById],
  );
  const adds = moves.filter((move) => move.kind === "add");
  const drops = moves.filter((move) => move.kind === "drop");
  const moveIds = useMemo(() => moves.map((move) => move.teamId), [moves]);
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
  const approveMoves = (batch: ContentionMove[]) => {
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
            {adds.length || drops.length
              ? ` · ${adds.length} new · ${drops.length} eliminated — each team stays put until you add or drop it`
              : ""}
          </p>
        </header>
      </section>

      {!snapshot ? (
        <p className="cbb-cont-note">
          Save a Bracketology projection to include the field, First 4 Out, and Next 4 Out. One-bid
          conference teams within {CONTENTION_WITHIN} of their leader are listed either way.
        </p>
      ) : null}

      {roster.length ? (
        <div className="cbb-cont-groups">
          {roster.map((group) => {
            const groupAdds = group.rows.flatMap((row) => {
              const move = moveById.get(row.teamId);
              return move?.kind === "add" ? [move] : [];
            });
            const groupDrops = group.rows.flatMap((row) => {
              const move = moveById.get(row.teamId);
              return move?.kind === "drop" ? [move] : [];
            });
            return (
              <section key={group.conference || group.label} className="cbb-cont-group">
                <div className="cbb-cont-group-head">
                  <h3>
                    {group.label}{" "}
                    <em>
                      {group.rows.length} {group.rows.length === 1 ? "team" : "teams"}
                    </em>
                  </h3>
                  {groupAdds.length > 1 || groupDrops.length > 1 ? (
                    <div className="cbb-cont-group-actions">
                      {groupAdds.length > 1 ? (
                        <button type="button" className="ghost-btn" onClick={() => approveMoves(groupAdds)}>
                          Add all
                        </button>
                      ) : null}
                      {groupDrops.length > 1 ? (
                        <button type="button" className="ghost-btn" onClick={() => approveMoves(groupDrops)}>
                          Drop all
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
                <ol className="cbb-scurve cbb-cont-list">
                  {group.rows.map((row, index) => {
                    const team = teamsById.get(row.teamId);
                    if (!team) return null;
                    const move = moveById.get(row.teamId);
                    const lastResult = lastResults.get(row.teamId) ?? null;
                    return (
                      <li key={row.teamId}>
                        <div
                          className={`cbb-scurve-row cbb-cont-row${onOpenTeam ? " is-openable" : ""}${
                            row.reasons.includes("field") ? " at-large" : ""
                          }${
                            row.reasons.includes("first-four-out") || row.reasons.includes("next-four-out")
                              ? " bubble"
                              : ""
                          }${move?.kind === "add" ? " is-pending-add" : ""}${
                            move?.kind === "drop" ? " is-pending-drop" : ""
                          }`}
                          role={onOpenTeam ? "button" : undefined}
                          tabIndex={onOpenTeam ? 0 : undefined}
                          onClick={onOpenTeam ? () => onOpenTeam(team.id) : undefined}
                          onKeyDown={
                            onOpenTeam
                              ? (event) => {
                                  if (event.key === "Enter" || event.key === " ") {
                                    event.preventDefault();
                                    onOpenTeam(team.id);
                                  }
                                }
                              : undefined
                          }
                          aria-label={onOpenTeam ? `${team.shortName} resume` : undefined}
                        >
                          <span className="cbb-scurve-rank">{index + 1}</span>
                          <TeamLogo team={team} />
                          <strong>
                            {team.shortName}
                            {lastResult ? (
                              <span className={`cbb-last-result${lastResult.startsWith("W") ? " is-win" : " is-loss"}`}>
                                {lastResult}
                              </span>
                            ) : null}
                          </strong>
                          <span className="cbb-scurve-meta">{formatRecord(team.wins, team.losses)}</span>
                          <span className="cbb-scurve-avg">{formatRank(row.average, 1)}</span>
                          <span className="cbb-cont-reasons">
                            {move?.kind === "add" ? <em>New</em> : null}
                            {move?.kind === "drop" ? <em>Pending drop</em> : null}
                            {row.reasons.map((reason) => (
                              <em key={reason}>{reasonLabel(row, reason, assignment, rankedIds)}</em>
                            ))}
                          </span>
                          <span className="cbb-cont-action">
                            {move ? (
                              <button
                                type="button"
                                className={move.kind === "add" ? "primary-btn" : "ghost-btn"}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  approve(move);
                                }}
                              >
                                {move.kind === "add" ? "Add" : "Drop"}
                              </button>
                            ) : null}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}
        </div>
      ) : (
        <p className="cbb-cont-note">No teams in contention yet.</p>
      )}
    </div>
  );
}
