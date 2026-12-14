import { sortByMetrics, spotForTeam, type FieldAssignment } from "./cbb-bracket";
import { shortCbbConference } from "./cbb-conferences";
import { overallAverage } from "./cbb-metrics";
import { CONTENTION_WITHIN } from "./cbb-season";
import type { CbbSnapshot, CbbTeam, CbbTeamMetrics } from "./cbb-types";

export type ContentionReason = "field" | "first-four-out" | "next-four-out" | "conference";

export type ContentionCandidate = {
  teamId: string;
  reasons: ContentionReason[];
  average: number | null;
  conferenceGap: number | null;
  conferenceLeaderId: string | null;
};

export type ContentionMove = {
  teamId: string;
  kind: "add" | "drop";
  reasons: ContentionReason[];
};

export function projectionContentionIds(snapshot: CbbSnapshot | null): {
  field: Set<string>;
  firstFourOut: Set<string>;
  nextFourOut: Set<string>;
  all: Set<string>;
} {
  const field = new Set<string>();
  const firstFourOut = new Set<string>();
  const nextFourOut = new Set<string>();
  if (!snapshot) return { field, firstFourOut, nextFourOut, all: new Set() };
  for (const id of snapshot.atLargeIds) field.add(id);
  for (const id of Object.values(snapshot.autoBidByConference)) field.add(id);
  for (const id of snapshot.firstFourOut) firstFourOut.add(id);
  for (const id of snapshot.nextFourOut) nextFourOut.add(id);
  return {
    field,
    firstFourOut,
    nextFourOut,
    all: new Set([...field, ...firstFourOut, ...nextFourOut]),
  };
}

/** True when the last projection has no at-large from this league (auto-bid only). */
export function conferenceExpectedOneBid(
  conference: string,
  snapshot: CbbSnapshot | null,
  teamsById: Map<string, CbbTeam>,
): boolean {
  if (!snapshot) return true;
  return !snapshot.atLargeIds.some((id) => teamsById.get(id)?.conference === conference);
}

export function fieldReasonLabel(
  teamId: string,
  assignment: FieldAssignment | null,
  rankedIds: string[] = [],
): string {
  if (!assignment) return "Field";
  const spot = spotForTeam(teamId, rankedIds, assignment);
  if (spot.seed == null) return "Field";
  return spot.playIn ? `${spot.seed}-seed PI` : `${spot.seed}-seed`;
}

export function conferenceLeaderAverages(
  teams: CbbTeam[],
  metrics: Map<string, CbbTeamMetrics>,
  eliminatedIds: Iterable<string> = [],
): Map<string, { teamId: string; average: number }> {
  const skip = eliminatedIds instanceof Set ? eliminatedIds : new Set(eliminatedIds);
  const best = new Map<string, { teamId: string; average: number }>();
  for (const team of teams) {
    if (skip.has(team.id)) continue;
    const average = overallAverage(metrics.get(team.id));
    if (average == null) continue;
    const current = best.get(team.conference);
    if (!current || average < current.average) {
      best.set(team.conference, { teamId: team.id, average });
    }
  }
  return best;
}

export function contentionCandidates(
  teams: CbbTeam[],
  metrics: Map<string, CbbTeamMetrics>,
  snapshot: CbbSnapshot | null,
  within = CONTENTION_WITHIN,
  eliminatedIds: Iterable<string> = [],
): ContentionCandidate[] {
  const skip = eliminatedIds instanceof Set ? eliminatedIds : new Set(eliminatedIds);
  const teamsById = new Map(teams.map((team) => [team.id, team]));
  const projection = projectionContentionIds(snapshot);
  const leaders = conferenceLeaderAverages(teams, metrics, skip);
  const byId = new Map<string, ContentionCandidate>();

  const upsert = (teamId: string, reason: ContentionReason, extra?: Partial<ContentionCandidate>) => {
    if (skip.has(teamId)) return;
    const existing = byId.get(teamId);
    if (existing) {
      if (!existing.reasons.includes(reason)) existing.reasons.push(reason);
      if (extra?.conferenceGap != null) existing.conferenceGap = extra.conferenceGap;
      if (extra?.conferenceLeaderId) existing.conferenceLeaderId = extra.conferenceLeaderId;
      return;
    }
    byId.set(teamId, {
      teamId,
      reasons: [reason],
      average: overallAverage(metrics.get(teamId)),
      conferenceGap: extra?.conferenceGap ?? null,
      conferenceLeaderId: extra?.conferenceLeaderId ?? null,
    });
  };

  for (const id of projection.field) upsert(id, "field");
  for (const id of projection.firstFourOut) upsert(id, "first-four-out");
  for (const id of projection.nextFourOut) upsert(id, "next-four-out");

  for (const team of teams) {
    const average = overallAverage(metrics.get(team.id));
    const leader = leaders.get(team.conference);
    if (average == null || !leader) continue;
    const gap = average - leader.average;
    if (gap > within) continue;
    if (!conferenceExpectedOneBid(team.conference, snapshot, teamsById)) continue;
    upsert(team.id, "conference", { conferenceGap: gap, conferenceLeaderId: leader.teamId });
  }
  const ids = sortByMetrics([...byId.keys()], teamsById, metrics);
  const reasonOrder: ContentionReason[] = ["field", "first-four-out", "next-four-out", "conference"];
  return ids.map((id) => {
    const row = byId.get(id)!;
    return {
      ...row,
      reasons: reasonOrder.filter((reason) => row.reasons.includes(reason)),
    };
  });
}

export function contentionMoves(
  candidates: Iterable<string>,
  approvedIds: string[] | null,
  eliminatedIds: Iterable<string> = [],
): ContentionMove[] {
  if (approvedIds == null) return [];
  const skip = eliminatedIds instanceof Set ? eliminatedIds : new Set(eliminatedIds);
  const candidateSet = new Set(
    [...(candidates instanceof Set ? candidates : new Set(candidates))].filter((id) => !skip.has(id)),
  );
  const approved = approvedIds.filter((id) => !skip.has(id));
  const approvedSet = new Set(approved);
  const moves: ContentionMove[] = [];
  for (const id of candidateSet) {
    if (!approvedSet.has(id)) moves.push({ teamId: id, kind: "add", reasons: [] });
  }
  for (const id of approved) {
    if (!candidateSet.has(id)) moves.push({ teamId: id, kind: "drop", reasons: [] });
  }
  return moves;
}

export function withCandidateReasons(
  moves: ContentionMove[],
  candidates: ContentionCandidate[],
): ContentionMove[] {
  const byId = new Map(candidates.map((row) => [row.teamId, row.reasons]));
  return moves.map((move) => ({
    ...move,
    reasons: byId.get(move.teamId) ?? move.reasons,
  }));
}

export function applyContentionMove(approvedIds: string[], move: ContentionMove): string[] {
  if (move.kind === "add") {
    if (approvedIds.includes(move.teamId)) return approvedIds;
    return [...approvedIds, move.teamId];
  }
  return approvedIds.filter((id) => id !== move.teamId);
}

export function applyContentionMoves(approvedIds: string[], moves: ContentionMove[]): string[] {
  return moves.reduce(applyContentionMove, approvedIds);
}

export function contentionRosterIds(
  candidates: Iterable<string>,
  approvedIds: string[] | null,
  eliminatedIds: Iterable<string> = [],
): string[] {
  const skip = eliminatedIds instanceof Set ? eliminatedIds : new Set(eliminatedIds);
  const ids =
    approvedIds == null
      ? [...(candidates instanceof Set ? candidates : new Set(candidates))]
      : [...approvedIds];
  return skip.size ? ids.filter((id) => !skip.has(id)) : ids;
}

/** Approved roster plus pending adds, so each conference list can host add/remove. */
export function contentionListIds(rosterIds: readonly string[], moves: readonly ContentionMove[]): string[] {
  const ids = [...rosterIds];
  const seen = new Set(ids);
  for (const move of moves) {
    if (move.kind === "add" && !seen.has(move.teamId)) {
      ids.push(move.teamId);
      seen.add(move.teamId);
    }
  }
  return ids;
}

export function compareAverage(left: number | null, right: number | null): number {
  if (left != null && right != null && left !== right) return left - right;
  if (left != null && right == null) return -1;
  if (left == null && right != null) return 1;
  return 0;
}

export type ContentionConferenceGroup<T extends { teamId: string; average: number | null }> = {
  conference: string;
  label: string;
  rows: T[];
};

export function groupContentionByConference<T extends { teamId: string; average: number | null }>(
  rows: T[],
  teamsById: Map<string, CbbTeam>,
): ContentionConferenceGroup<T>[] {
  const grouped = new Map<string, T[]>();
  for (const row of rows) {
    const conference = teamsById.get(row.teamId)?.conference ?? "";
    const list = grouped.get(conference) ?? [];
    list.push(row);
    grouped.set(conference, list);
  }
  return [...grouped.entries()]
    .sort(([left], [right]) => shortCbbConference(left).localeCompare(shortCbbConference(right)))
    .map(([conference, list]) => ({
      conference,
      label: shortCbbConference(conference) || "Independent",
      rows: [...list].sort(
        (left, right) => compareAverage(left.average, right.average) || left.teamId.localeCompare(right.teamId),
      ),
    }));
}
