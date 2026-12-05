"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  EMPTY_QUALIFYING_STATE,
  type QualifyingState,
  type Score,
} from "./world-cup-qualifying";

export const WC_QUAL_STORAGE_KEY = "cfb26-wc-2030-qualifying-v2";

let memory: QualifyingState = EMPTY_QUALIFYING_STATE;
let hydrated = false;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function isScore(value: unknown): value is Score {
  if (!value || typeof value !== "object") return false;
  const row = value as Score;
  const ok = (item: unknown) => item === null || (typeof item === "number" && item >= 0 && item < 100);
  return ok(row.home) && ok(row.away);
}

function sanitize(value: unknown): QualifyingState {
  if (!value || typeof value !== "object") return { ...EMPTY_QUALIFYING_STATE };
  const row = value as Partial<QualifyingState>;
  const overviewSlots: QualifyingState["overviewSlots"] = {};
  if (row.overviewSlots && typeof row.overviewSlots === "object") {
    for (const [key, id] of Object.entries(row.overviewSlots)) {
      if (typeof id === "string") overviewSlots[key] = id;
    }
  }
  const groupTeams: QualifyingState["groupTeams"] = {};
  if (row.groupTeams && typeof row.groupTeams === "object") {
    for (const [key, teams] of Object.entries(row.groupTeams)) {
      if (!Array.isArray(teams)) continue;
      groupTeams[key] = teams.map((id) => (typeof id === "string" ? id : null));
    }
  }
  const scores: QualifyingState["scores"] = {};
  if (row.scores && typeof row.scores === "object") {
    for (const [key, score] of Object.entries(row.scores)) {
      if (isScore(score)) scores[key] = score;
    }
  }
  const tieTeams: QualifyingState["tieTeams"] = {};
  if (row.tieTeams && typeof row.tieTeams === "object") {
    for (const [key, sides] of Object.entries(row.tieTeams)) {
      if (!sides || typeof sides !== "object") continue;
      const home = (sides as { home?: unknown }).home;
      const away = (sides as { away?: unknown }).away;
      tieTeams[key] = {
        home: typeof home === "string" ? home : null,
        away: typeof away === "string" ? away : null,
      };
    }
  }
  return { overviewSlots, groupTeams, scores, tieTeams };
}

function loadFromStorage() {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(WC_QUAL_STORAGE_KEY);
    if (raw) memory = sanitize(JSON.parse(raw));
  } catch {
    memory = EMPTY_QUALIFYING_STATE;
  }
}

function read(): QualifyingState {
  if (typeof window !== "undefined" && !hydrated) {
    loadFromStorage();
    hydrated = true;
  }
  return memory;
}

function write(next: QualifyingState) {
  memory = next;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(WC_QUAL_STORAGE_KEY, JSON.stringify(next));
  }
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useWorldCupQualifying() {
  const state = useSyncExternalStore(subscribe, read, () => EMPTY_QUALIFYING_STATE);

  const setState = useCallback((updater: (prev: QualifyingState) => QualifyingState) => {
    write(updater(read()));
  }, []);

  const setOverviewSlot = useCallback((slotId: string, nationId: string | null) => {
    setState((prev) => {
      const overviewSlots = { ...prev.overviewSlots };
      if (nationId) overviewSlots[slotId] = nationId;
      else delete overviewSlots[slotId];
      return { ...prev, overviewSlots };
    });
  }, [setState]);

  const setGroupTeam = useCallback((groupId: string, slot: number, nationId: string | null) => {
    setState((prev) => {
      const current = [...(prev.groupTeams[groupId] ?? [])];
      while (current.length < slot) current.push(null);
      current[slot - 1] = nationId;
      return { ...prev, groupTeams: { ...prev.groupTeams, [groupId]: current } };
    });
  }, [setState]);

  const setScore = useCallback((id: string, score: Score) => {
    setState((prev) => ({ ...prev, scores: { ...prev.scores, [id]: score } }));
  }, [setState]);

  const setTieTeam = useCallback(
    (tieId: string, side: "home" | "away", nationId: string | null) => {
      setState((prev) => {
        const current = prev.tieTeams[tieId] ?? { home: null, away: null };
        return {
          ...prev,
          tieTeams: { ...prev.tieTeams, [tieId]: { ...current, [side]: nationId } },
        };
      });
    },
    [setState],
  );

  return { state, setOverviewSlot, setGroupTeam, setScore, setTieTeam };
}
