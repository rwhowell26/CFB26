"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  FBS_TEAM_COUNT,
  LEGACY_STORAGE_KEY,
  PRESEASON_WEEK,
  SEASON_YEAR,
  STORAGE_KEY,
  WEEK_ONE,
  WEEK_ZERO,
  formatWeekLabel,
} from "./season";
import type { PairwiseSession, PlayoffRaceState, PlayoffStatus, RankingStore, WeekSnapshot } from "./types";
import { emptyPlayoffRace } from "./playoff-race";
import { sanitizeBowlFlags, sanitizeBowlPicks } from "./bowls";

/** Bump when storage shape/migration rules change. */
export const STORE_SCHEMA_VERSION = 10;

function emptyStore(activeWeek = PRESEASON_WEEK): RankingStore {
  return {
    season: SEASON_YEAR,
    schemaVersion: STORE_SCHEMA_VERSION,
    activeWeek,
    drafts: {},
    snapshots: {},
    bowlPicks: {},
    bowlFlags: {},
  };
}

/**
 * Move ballot data from old Week-0 slot (key "0") into Preseason (-1),
 * since Week 0 is now reserved for early-season games.
 */
export function migrateWeekZeroSlotToPreseason(store: RankingStore): RankingStore {
  const preKey = String(PRESEASON_WEEK);
  const oldKey = String(WEEK_ZERO);
  const drafts = { ...store.drafts };
  const snapshots = { ...store.snapshots };

  const hasPre = (drafts[preKey]?.length ?? 0) > 0 || Boolean(snapshots[preKey]);
  const hasOld = (drafts[oldKey]?.length ?? 0) > 0 || Boolean(snapshots[oldKey]);

  if (hasOld && !hasPre) {
    if (drafts[oldKey]) {
      drafts[preKey] = [...drafts[oldKey]];
      delete drafts[oldKey];
    }
    if (snapshots[oldKey]) {
      snapshots[preKey] = {
        ...snapshots[oldKey],
        week: PRESEASON_WEEK,
        label: formatWeekLabel(PRESEASON_WEEK),
      };
      delete snapshots[oldKey];
    }
  }

  let activeWeek = store.activeWeek;
  if (activeWeek === WEEK_ZERO && ((drafts[preKey]?.length ?? 0) > 0 || snapshots[preKey])) {
    activeWeek = PRESEASON_WEEK;
  }
  if (typeof activeWeek !== "number") activeWeek = PRESEASON_WEEK;

  return {
    ...store,
    drafts,
    snapshots,
    activeWeek,
    schemaVersion: STORE_SCHEMA_VERSION,
  };
}

/**
 * Move the current ballot into Preseason.
 * Prefers activeWeek data, otherwise the fullest non-empty week.
 */
export function migrateRankingsToPreseason(store: RankingStore): RankingStore {
  const preKey = String(PRESEASON_WEEK);
  const drafts = { ...store.drafts };
  const snapshots = { ...store.snapshots };
  const activeKey = String(
    typeof store.activeWeek === "number" ? store.activeWeek : 1,
  );

  let sourceKey: string | null = null;
  if ((drafts[activeKey]?.length ?? 0) > 0 || snapshots[activeKey]) {
    sourceKey = activeKey;
  } else {
    let bestLen = 0;
    const keys = new Set([...Object.keys(drafts), ...Object.keys(snapshots)]);
    for (const key of keys) {
      const len = Math.max(
        drafts[key]?.length ?? 0,
        snapshots[key]?.rankedIds.length ?? 0,
      );
      if (len > bestLen) {
        bestLen = len;
        sourceKey = key;
      }
    }
  }

  if (!sourceKey) {
    return {
      ...store,
      drafts,
      snapshots,
      activeWeek: PRESEASON_WEEK,
      schemaVersion: STORE_SCHEMA_VERSION,
    };
  }

  if (sourceKey !== preKey) {
    if (drafts[sourceKey]?.length) {
      drafts[preKey] = [...drafts[sourceKey]];
      delete drafts[sourceKey];
    }
    if (snapshots[sourceKey]) {
      const prior = snapshots[sourceKey];
      snapshots[preKey] = {
        ...prior,
        week: PRESEASON_WEEK,
        label: formatWeekLabel(PRESEASON_WEEK),
      };
      delete snapshots[sourceKey];
    }
  }

  return {
    ...store,
    drafts,
    snapshots,
    activeWeek: PRESEASON_WEEK,
    schemaVersion: STORE_SCHEMA_VERSION,
  };
}

function normalizeStore(parsed: RankingStore): RankingStore {
  const activeWeek =
    typeof parsed.activeWeek === "number" ? parsed.activeWeek : PRESEASON_WEEK;
  let store: RankingStore = {
    ...emptyStore(activeWeek),
    ...parsed,
    drafts: parsed.drafts || {},
    snapshots: parsed.snapshots || {},
  };

  const version = store.schemaVersion ?? 1;
  if (version < 3) {
    store = migrateRankingsToPreseason(store);
  }
  if (version < 4) {
    store = migrateWeekZeroSlotToPreseason(store);
  }
  if (version < 6) {
    store = migrateWeekTwoBallotToWeekOne(store);
  }
  if (version < 7) {
    store = migrateWeekFiveBallotToWeekFour(store);
  }
  if (version < 8) {
    store = migrateWeekSixBallotToWeekFive(store);
  }

  const bowlPicks = sanitizeBowlPicks(store.bowlPicks);
  return {
    ...store,
    pairwise: sanitizePairwise(store.pairwise),
    playoffRace: sanitizePlayoffRace(store.playoffRace),
    bowlPicks,
    bowlFlags: sanitizeBowlFlags(store.bowlFlags, bowlPicks),
    schemaVersion: STORE_SCHEMA_VERSION,
  };
}

/**
 * The Build tab wrote the Week 1 ballot into Week 2 when ESPN rolled
 * to Week 2. Move that list back to Week 1 and leave Week 2 empty.
 */
export function migrateWeekTwoBallotToWeekOne(store: RankingStore): RankingStore {
  const w1 = String(WEEK_ONE);
  const w2 = "2";
  const drafts = { ...store.drafts };
  const snapshots = { ...store.snapshots };
  const week2Draft = drafts[w2] ?? [];
  const week2Snap = snapshots[w2];
  const source = week2Draft.length ? week2Draft : week2Snap?.rankedIds ?? [];

  if (!source.length) {
    return { ...store, drafts, snapshots };
  }

  drafts[w1] = [...source];
  delete drafts[w2];

  if (week2Snap) {
    snapshots[w1] = {
      ...week2Snap,
      week: WEEK_ONE,
      label: formatWeekLabel(WEEK_ONE),
    };
    delete snapshots[w2];
  }

  const pairwiseWeek = store.pairwise?.week;
  const pairwise =
    pairwiseWeek === WEEK_ONE || pairwiseWeek === 2 ? undefined : store.pairwise;

  return {
    ...store,
    drafts,
    snapshots,
    pairwise,
    activeWeek: 2,
  };
}

/**
 * The Build tab wrote the Week 4 ballot into Week 5 when ESPN rolled
 * to Week 5. Move that list back to Week 4 and leave Week 5 empty.
 */
export function migrateWeekFiveBallotToWeekFour(store: RankingStore): RankingStore {
  const w4 = "4";
  const w5 = "5";
  const drafts = { ...store.drafts };
  const snapshots = { ...store.snapshots };
  const week5Draft = drafts[w5] ?? [];
  const week5Snap = snapshots[w5];
  const source = week5Draft.length ? week5Draft : week5Snap?.rankedIds ?? [];

  if (!source.length) {
    return { ...store, drafts, snapshots };
  }

  drafts[w4] = [...source];
  delete drafts[w5];

  if (week5Snap) {
    snapshots[w4] = {
      ...week5Snap,
      week: 4,
      label: formatWeekLabel(4),
    };
    delete snapshots[w5];
  }

  const pairwiseWeek = store.pairwise?.week;
  const pairwise =
    pairwiseWeek === 4 || pairwiseWeek === 5 ? undefined : store.pairwise;

  return {
    ...store,
    drafts,
    snapshots,
    pairwise,
    activeWeek: 5,
  };
}

/**
 * The Build tab wrote the Week 5 ballot into Week 6 when ESPN rolled
 * to Week 6. Move that list back to Week 5 and leave Week 6 empty.
 */
export function migrateWeekSixBallotToWeekFive(store: RankingStore): RankingStore {
  const w5 = "5";
  const w6 = "6";
  const drafts = { ...store.drafts };
  const snapshots = { ...store.snapshots };
  const week6Draft = drafts[w6] ?? [];
  const week6Snap = snapshots[w6];
  const source = week6Draft.length ? week6Draft : week6Snap?.rankedIds ?? [];

  if (!source.length) {
    return { ...store, drafts, snapshots };
  }

  drafts[w5] = [...source];
  delete drafts[w6];

  if (week6Snap) {
    snapshots[w5] = {
      ...week6Snap,
      week: 5,
      label: formatWeekLabel(5),
    };
    delete snapshots[w6];
  }

  const pairwiseWeek = store.pairwise?.week;
  const pairwise =
    pairwiseWeek === 5 || pairwiseWeek === 6 ? undefined : store.pairwise;

  return {
    ...store,
    drafts,
    snapshots,
    pairwise,
    activeWeek: 6,
  };
}

function sanitizePairwise(value: RankingStore["pairwise"]): PairwiseSession | undefined {
  if (!value || typeof value.week !== "number" || !Array.isArray(value.queue)) {
    return undefined;
  }
  return {
    week: value.week,
    queue: [...value.queue],
    insertingId: typeof value.insertingId === "string" ? value.insertingId : null,
    lo: typeof value.lo === "number" ? value.lo : 0,
    hi: typeof value.hi === "number" ? value.hi : 0,
    sincePair: typeof value.sincePair === "number" ? value.sincePair : 0,
    scrubConfirmed: Array.isArray(value.scrubConfirmed)
      ? value.scrubConfirmed.filter((id): id is string => typeof id === "string")
      : [],
    scrubPhase:
      value.scrubPhase === 2 || value.scrubPhase === 3 ? value.scrubPhase : 1,
    scrubClimbingId: typeof value.scrubClimbingId === "string" ? value.scrubClimbingId : null,
    scrubBlendGroup: typeof value.scrubBlendGroup === "number" ? value.scrubBlendGroup : null,
    history: Array.isArray(value.history) ? value.history : [],
  };
}

const PLAYOFF_STATUSES = new Set<PlayoffStatus>([
  "destiny",
  "alive",
  "clinched",
  "out-loss",
  "eliminated",
]);

function sanitizeRecordMap(
  value: unknown,
): Record<string, { wins: number; losses: number }> {
  if (!value || typeof value !== "object") return {};
  const next: Record<string, { wins: number; losses: number }> = {};
  for (const [id, rec] of Object.entries(value as Record<string, unknown>)) {
    if (!rec || typeof rec !== "object") continue;
    const row = rec as { wins?: unknown; losses?: unknown };
    next[id] = {
      wins: typeof row.wins === "number" && row.wins >= 0 ? row.wins : 0,
      losses: typeof row.losses === "number" && row.losses >= 0 ? row.losses : 0,
    };
  }
  return next;
}

function sanitizeEliminatedOn(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {};
  const next: Record<string, string> = {};
  for (const [id, item] of Object.entries(value as Record<string, unknown>)) {
    if (typeof item === "string" && /^\d{4}-\d{2}-\d{2}/.test(item)) {
      next[id] = item.slice(0, 10);
    }
  }
  return next;
}

function sanitizePlayoffRace(value: RankingStore["playoffRace"]): PlayoffRaceState {
  if (!value || typeof value !== "object") return emptyPlayoffRace();
  const status: Record<string, PlayoffStatus> = {};
  if (value.status && typeof value.status === "object") {
    for (const [id, item] of Object.entries(value.status)) {
      if (PLAYOFF_STATUSES.has(item as PlayoffStatus)) {
        status[id] = item as PlayoffStatus;
      }
    }
  }
  return {
    records: sanitizeRecordMap(value.records),
    status,
    appliedGameIds: Array.isArray(value.appliedGameIds)
      ? value.appliedGameIds.filter((id): id is string => typeof id === "string")
      : [],
    notreDameRecord: {
      wins:
        typeof value.notreDameRecord?.wins === "number" && value.notreDameRecord.wins >= 0
          ? value.notreDameRecord.wins
          : 0,
      losses:
        typeof value.notreDameRecord?.losses === "number" &&
        value.notreDameRecord.losses >= 0
          ? value.notreDameRecord.losses
          : 0,
    },
    playoffEliminatedIds: Array.isArray(value.playoffEliminatedIds)
      ? value.playoffEliminatedIds.filter((id): id is string => typeof id === "string")
      : [],
    eliminatedOn: sanitizeEliminatedOn(value.eliminatedOn),
    seedVersion:
      typeof value.seedVersion === "number" && value.seedVersion >= 0
        ? value.seedVersion
        : 0,
  };
}

let memoryStore: RankingStore = emptyStore();
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  memoryStore = loadStore();
}

function emit() {
  for (const listener of listeners) listener();
}

function readRawStore(): RankingStore | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as RankingStore;

    const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      const migrated = normalizeStore(JSON.parse(legacy) as RankingStore);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadStore(): RankingStore {
  if (typeof window === "undefined") return emptyStore();
  try {
    const parsed = readRawStore();
    if (!parsed) return emptyStore();
    if (parsed.season !== SEASON_YEAR) return emptyStore();
    const normalized = normalizeStore(parsed);
    const priorVersion = parsed.schemaVersion ?? 1;
    if (priorVersion < STORE_SCHEMA_VERSION) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    }
    return normalized;
  } catch {
    return emptyStore();
  }
}

export function saveStore(store: RankingStore) {
  memoryStore = {
    ...store,
    schemaVersion: STORE_SCHEMA_VERSION,
  };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryStore));
  }
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): RankingStore {
  return memoryStore;
}

const serverSnapshot = emptyStore();

function getServerSnapshot(): RankingStore {
  return serverSnapshot;
}

export function hydrateStoreFromLocalStorage(): RankingStore {
  memoryStore = loadStore();
  emit();
  return memoryStore;
}

export function useRankingStore(): [RankingStore, (next: RankingStore) => void] {
  const store = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const setStore = useCallback((next: RankingStore) => {
    saveStore(next);
  }, []);
  return [store, setStore];
}

export function weekKey(week: number) {
  return String(week);
}

export function getDraftOrder(store: RankingStore, week: number): string[] {
  return store.drafts[weekKey(week)] ?? [];
}

export type PriorBallot = {
  week: number;
  label: string;
  rankedIds: string[];
  source: "snapshot" | "draft";
};

/** Weeks that have a saved snapshot or a non-empty draft, oldest first. */
export function ballotWeeks(store: RankingStore): number[] {
  const weeks = new Set<number>();
  for (const [key, ids] of Object.entries(store.drafts)) {
    const n = Number(key);
    if (Number.isFinite(n) && ids.length > 0) weeks.add(n);
  }
  for (const snap of Object.values(store.snapshots)) {
    if (snap.rankedIds.length > 0) weeks.add(snap.week);
  }
  return [...weeks].sort((a, b) => a - b);
}

/** Snapshot ballot when saved; otherwise the in-progress draft. */
export function ballotForWeek(store: RankingStore, week: number): PriorBallot | null {
  const snap = store.snapshots[weekKey(week)];
  if (snap?.rankedIds.length) {
    return {
      week,
      label: snap.label || formatWeekLabel(week),
      rankedIds: [...snap.rankedIds],
      source: "snapshot",
    };
  }
  const draft = store.drafts[weekKey(week)];
  if (draft?.length) {
    return {
      week,
      label: formatWeekLabel(week),
      rankedIds: [...draft],
      source: "draft",
    };
  }
  return null;
}

/** Nearest earlier week that has a saved snapshot or a non-empty draft. */
export function previousWeekBallot(
  store: RankingStore,
  currentWeek: number,
): PriorBallot | null {
  const prior = ballotWeeks(store).filter((w) => w < currentWeek);
  const week = prior.length ? prior[prior.length - 1] : undefined;
  return week == null ? null : ballotForWeek(store, week);
}

export function setDraftOrder(
  store: RankingStore,
  week: number,
  rankedIds: string[],
): RankingStore {
  return {
    ...store,
    activeWeek: week,
    drafts: {
      ...store.drafts,
      [weekKey(week)]: rankedIds,
    },
  };
}

export function setPairwiseProgress(
  store: RankingStore,
  week: number,
  rankedIds: string[],
  pairwise: PairwiseSession | undefined,
): RankingStore {
  return {
    ...setDraftOrder(store, week, rankedIds),
    pairwise,
  };
}

export function saveSnapshot(
  store: RankingStore,
  week: number,
  label: string,
  rankedIds: string[],
): RankingStore {
  if (rankedIds.length !== FBS_TEAM_COUNT) {
    throw new Error(`Snapshot requires all ${FBS_TEAM_COUNT} teams ranked.`);
  }
  const snapshot: WeekSnapshot = {
    week,
    label,
    rankedIds: [...rankedIds],
    updatedAt: new Date().toISOString(),
    locked: true,
  };
  return {
    ...store,
    activeWeek: week,
    drafts: {
      ...store.drafts,
      [weekKey(week)]: [...rankedIds],
    },
    snapshots: {
      ...store.snapshots,
      [weekKey(week)]: snapshot,
    },
  };
}

export function clearDraft(store: RankingStore, week: number): RankingStore {
  const drafts = { ...store.drafts };
  delete drafts[weekKey(week)];
  return { ...store, drafts };
}

export function exportStoreJson(store: RankingStore): string {
  return JSON.stringify(store, null, 2);
}

export function importStoreJson(raw: string): RankingStore {
  const parsed = JSON.parse(raw) as RankingStore;
  if (parsed.season !== SEASON_YEAR) {
    throw new Error(`Expected season ${SEASON_YEAR}`);
  }
  return normalizeStore(parsed);
}

export type TeamRankPoint = {
  week: number;
  rank: number | null;
  label: string;
  source: "snapshot";
};

/** Saved snapshot weeks only, oldest first. Includes Preseason and Week 0 when saved. */
export function snapshotWeeks(store: RankingStore): number[] {
  return Object.values(store.snapshots)
    .filter((snap) => snap.rankedIds.length > 0)
    .map((snap) => snap.week)
    .sort((a, b) => a - b);
}

export function teamRankHistory(store: RankingStore, teamId: string): TeamRankPoint[] {
  return snapshotWeeks(store).map((week) => {
    const snap = store.snapshots[weekKey(week)];
    const idx = snap?.rankedIds.indexOf(teamId) ?? -1;
    return {
      week,
      label: snap?.label || formatWeekLabel(week),
      rank: idx >= 0 ? idx + 1 : null,
      source: "snapshot",
    };
  });
}

export type PriorRank = {
  rank: number;
  week: number;
  label: string;
};

/** Most recent saved ballot rank for each team. */
export function mostRecentPriorRanks(store: RankingStore): Map<string, PriorRank> {
  const map = new Map<string, PriorRank>();
  const snaps = Object.values(store.snapshots).sort((a, b) => a.week - b.week);
  for (const snap of snaps) {
    snap.rankedIds.forEach((id, index) => {
      map.set(id, {
        rank: index + 1,
        week: snap.week,
        label: snap.label,
      });
    });
  }
  return map;
}

export type ResumeRank = {
  rank: number;
  source: "current" | "prior";
  week?: number;
  label?: string;
};

/**
 * Current-week rank when the team is on this week's ballot;
 * otherwise fall back to the most recent saved weekly rank.
 */
export function resolveResumeRank(
  teamId: string,
  currentRanks: Map<string, number>,
  priorRanks: Map<string, PriorRank>,
): ResumeRank | null {
  const current = currentRanks.get(teamId);
  if (current != null) {
    return { rank: current, source: "current" };
  }
  const prior = priorRanks.get(teamId);
  if (prior) {
    return {
      rank: prior.rank,
      source: "prior",
      week: prior.week,
      label: prior.label,
    };
  }
  return null;
}

export function resumeRankMap(
  currentRanks: Map<string, number>,
  priorRanks: Map<string, PriorRank>,
  teamIds: string[],
): Map<string, number> {
  const map = new Map<string, number>();
  for (const id of teamIds) {
    const resolved = resolveResumeRank(id, currentRanks, priorRanks);
    if (resolved) map.set(id, resolved.rank);
  }
  return map;
}
