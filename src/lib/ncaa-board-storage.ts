"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  EMPTY_TITLE_OVERRIDES,
  applyTitleOverride,
  clearTitleOverride,
  sanitizeTitleOverrides,
  type NcaaBoard,
  type NcaaTitleOverrides,
} from "./ncaa-championships";
import {
  EMPTY_FIELD_OVERRIDES,
  addFieldTeam,
  clearField,
  eliminateFieldTeam,
  restoreFieldTeam,
  sanitizeFieldOverrides,
  setFieldDate,
  type NcaaFieldOverrides,
} from "./ncaa-fields";

export type NcaaBoardMemory = {
  titles: NcaaTitleOverrides;
  fields: NcaaFieldOverrides;
};

const EMPTY_MEMORY: NcaaBoardMemory = {
  titles: EMPTY_TITLE_OVERRIDES,
  fields: EMPTY_FIELD_OVERRIDES,
};

type Store = {
  memory: NcaaBoardMemory;
  hydrated: boolean;
  listeners: Set<() => void>;
};

const stores = new Map<string, Store>();

function getStore(storageKey: string): Store {
  const existing = stores.get(storageKey);
  if (existing) return existing;
  const created: Store = {
    memory: EMPTY_MEMORY,
    hydrated: false,
    listeners: new Set(),
  };
  stores.set(storageKey, created);
  return created;
}

function emit(store: Store) {
  for (const listener of store.listeners) listener();
}

function parseStored(value: unknown): NcaaBoardMemory {
  if (!value || typeof value !== "object") return EMPTY_MEMORY;
  const row = value as Record<string, unknown>;
  if ("titles" in row || "fields" in row) {
    return {
      titles: sanitizeTitleOverrides(row.titles),
      fields: sanitizeFieldOverrides(row.fields),
    };
  }
  return { titles: sanitizeTitleOverrides(value), fields: EMPTY_FIELD_OVERRIDES };
}

function loadFromStorage(storageKey: string, store: Store) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw) store.memory = parseStored(JSON.parse(raw));
  } catch {
    store.memory = EMPTY_MEMORY;
  }
}

function read(storageKey: string): NcaaBoardMemory {
  const store = getStore(storageKey);
  if (typeof window !== "undefined" && !store.hydrated) {
    loadFromStorage(storageKey, store);
    store.hydrated = true;
  }
  return store.memory;
}

function persist(storageKey: string, next: NcaaBoardMemory) {
  const store = getStore(storageKey);
  const titles = Object.keys(next.titles).length > 0 ? next.titles : EMPTY_TITLE_OVERRIDES;
  const fields = Object.keys(next.fields).length > 0 ? next.fields : EMPTY_FIELD_OVERRIDES;
  store.memory = { titles, fields };
  if (typeof window !== "undefined") {
    if (titles !== EMPTY_TITLE_OVERRIDES || fields !== EMPTY_FIELD_OVERRIDES) {
      window.localStorage.setItem(storageKey, JSON.stringify(store.memory));
    } else {
      window.localStorage.removeItem(storageKey);
    }
  }
  emit(store);
}

export function useNcaaStoredBoard(storageKey: string, board: NcaaBoard) {
  const subscribe = useCallback(
    (listener: () => void) => {
      const store = getStore(storageKey);
      store.listeners.add(listener);
      return () => {
        store.listeners.delete(listener);
      };
    },
    [storageKey],
  );
  const getSnapshot = useCallback(() => read(storageKey), [storageKey]);
  const store = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY_MEMORY);

  const setChampion = useCallback(
    (sportId: string, year: string, raw: string) => {
      const current = read(storageKey);
      persist(storageKey, {
        ...current,
        titles: applyTitleOverride(current.titles, sportId, year, raw, board),
      });
    },
    [board, storageKey],
  );

  const restoreChampion = useCallback(
    (sportId: string, year: string) => {
      const current = read(storageKey);
      persist(storageKey, { ...current, titles: clearTitleOverride(current.titles, sportId, year) });
    },
    [storageKey],
  );

  const addContender = useCallback(
    (sportId: string, year: string, name: string) => {
      const current = read(storageKey);
      persist(storageKey, { ...current, fields: addFieldTeam(current.fields, sportId, year, name) });
    },
    [storageKey],
  );

  const eliminateContender = useCallback(
    (sportId: string, year: string, name: string) => {
      const current = read(storageKey);
      persist(storageKey, {
        ...current,
        fields: eliminateFieldTeam(current.fields, sportId, year, name),
      });
    },
    [storageKey],
  );

  const restoreContender = useCallback(
    (sportId: string, year: string, name: string) => {
      const current = read(storageKey);
      persist(storageKey, {
        ...current,
        fields: restoreFieldTeam(current.fields, sportId, year, name),
      });
    },
    [storageKey],
  );

  const setNextGame = useCallback(
    (sportId: string, year: string, nextDate: string) => {
      const current = read(storageKey);
      persist(storageKey, { ...current, fields: setFieldDate(current.fields, sportId, year, nextDate) });
    },
    [storageKey],
  );

  const clearContenders = useCallback(
    (sportId: string, year: string) => {
      const current = read(storageKey);
      persist(storageKey, { ...current, fields: clearField(current.fields, sportId, year) });
    },
    [storageKey],
  );

  return {
    overrides: store.titles,
    fields: store.fields,
    setChampion,
    restoreChampion,
    addContender,
    eliminateContender,
    restoreContender,
    setNextGame,
    clearContenders,
  };
}
