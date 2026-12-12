"use client";

import { useCallback, useSyncExternalStore } from "react";
import { emptyStore, STORE_SCHEMA_VERSION } from "./dynasty";
import { BOARDS, CLASS_YEARS, POSITIONS, type Board, type DynastyStore, type Player } from "./types";

export const STORAGE_KEY = "gophers-dynasty-v1";

function isBoard(value: unknown): value is Board {
  return BOARDS.includes(value as Board);
}

function sanitizePlayer(value: unknown): Player | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Partial<Player>;
  if (typeof row.id !== "string" || typeof row.name !== "string" || !row.name.trim()) return null;
  if (!POSITIONS.includes(row.position as Player["position"])) return null;
  if (!CLASS_YEARS.includes(row.classYear as Player["classYear"])) return null;
  if (!isBoard(row.board)) return null;
  return {
    id: row.id,
    name: row.name.trim(),
    position: row.position as Player["position"],
    overall: typeof row.overall === "number" ? row.overall : 70,
    classYear: row.classYear as Player["classYear"],
    yearsLeft: typeof row.yearsLeft === "number" ? row.yearsLeft : 1,
    depth: typeof row.depth === "number" ? row.depth : 1,
    nil: typeof row.nil === "number" ? row.nil : 0,
    board: row.board,
  };
}

function sanitizeStore(value: unknown): DynastyStore {
  const base = emptyStore();
  if (!value || typeof value !== "object") return base;
  const raw = value as Partial<DynastyStore>;
  const players = Array.isArray(raw.players)
    ? raw.players.flatMap((item) => {
        const player = sanitizePlayer(item);
        return player ? [player] : [];
      })
    : [];
  return {
    schemaVersion: STORE_SCHEMA_VERSION,
    season: typeof raw.season === "number" && raw.season >= 2000 ? Math.round(raw.season) : base.season,
    players,
  };
}

function readStore(): DynastyStore {
  if (typeof window === "undefined") return emptyStore();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyStore();
    return sanitizeStore(JSON.parse(raw) as unknown);
  } catch {
    return emptyStore();
  }
}

const EMPTY_STORE = emptyStore();
let memory = EMPTY_STORE;
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  memory = readStore();
}

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getClientSnapshot() {
  return memory;
}

function getServerSnapshot() {
  return EMPTY_STORE;
}

export function useDynastyStore(): [DynastyStore, (next: DynastyStore) => void] {
  const store = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
  const setStore = useCallback((next: DynastyStore) => {
    memory = sanitizeStore(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
    emit();
  }, []);
  return [store, setStore];
}
