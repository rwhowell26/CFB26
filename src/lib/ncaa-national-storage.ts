"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  EMPTY_TITLE_OVERRIDES,
  applyTitleOverride,
  clearTitleOverride,
  sanitizeTitleOverrides,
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

export const NCAA_NATIONAL_STORAGE_KEY = "cfb26-ncaa-national-v1";

type NcaaNationalMemory = {
  titles: NcaaTitleOverrides;
  fields: NcaaFieldOverrides;
};

const EMPTY_MEMORY: NcaaNationalMemory = {
  titles: EMPTY_TITLE_OVERRIDES,
  fields: EMPTY_FIELD_OVERRIDES,
};

let memory: NcaaNationalMemory = EMPTY_MEMORY;
let hydrated = false;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function parseStored(value: unknown): NcaaNationalMemory {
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

function loadFromStorage() {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(NCAA_NATIONAL_STORAGE_KEY);
    if (raw) memory = parseStored(JSON.parse(raw));
  } catch {
    memory = EMPTY_MEMORY;
  }
}

function read(): NcaaNationalMemory {
  if (typeof window !== "undefined" && !hydrated) {
    loadFromStorage();
    hydrated = true;
  }
  return memory;
}

function persist(next: NcaaNationalMemory) {
  const titles = Object.keys(next.titles).length > 0 ? next.titles : EMPTY_TITLE_OVERRIDES;
  const fields = Object.keys(next.fields).length > 0 ? next.fields : EMPTY_FIELD_OVERRIDES;
  memory = { titles, fields };
  if (typeof window !== "undefined") {
    if (titles !== EMPTY_TITLE_OVERRIDES || fields !== EMPTY_FIELD_OVERRIDES) {
      window.localStorage.setItem(NCAA_NATIONAL_STORAGE_KEY, JSON.stringify(memory));
    } else {
      window.localStorage.removeItem(NCAA_NATIONAL_STORAGE_KEY);
    }
  }
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useNcaaNational() {
  const store = useSyncExternalStore(subscribe, read, () => EMPTY_MEMORY);

  const setChampion = useCallback((sportId: string, year: string, raw: string) => {
    const current = read();
    persist({ ...current, titles: applyTitleOverride(current.titles, sportId, year, raw) });
  }, []);

  const restoreChampion = useCallback((sportId: string, year: string) => {
    const current = read();
    persist({ ...current, titles: clearTitleOverride(current.titles, sportId, year) });
  }, []);

  const addContender = useCallback((sportId: string, year: string, name: string) => {
    const current = read();
    persist({ ...current, fields: addFieldTeam(current.fields, sportId, year, name) });
  }, []);

  const eliminateContender = useCallback((sportId: string, year: string, name: string) => {
    const current = read();
    persist({ ...current, fields: eliminateFieldTeam(current.fields, sportId, year, name) });
  }, []);

  const restoreContender = useCallback((sportId: string, year: string, name: string) => {
    const current = read();
    persist({ ...current, fields: restoreFieldTeam(current.fields, sportId, year, name) });
  }, []);

  const setNextGame = useCallback((sportId: string, year: string, nextDate: string) => {
    const current = read();
    persist({ ...current, fields: setFieldDate(current.fields, sportId, year, nextDate) });
  }, []);

  const clearContenders = useCallback((sportId: string, year: string) => {
    const current = read();
    persist({ ...current, fields: clearField(current.fields, sportId, year) });
  }, []);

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
