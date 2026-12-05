"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  EMPTY_TITLE_OVERRIDES,
  applyTitleOverride,
  clearTitleOverride,
  sanitizeTitleOverrides,
  type NcaaTitleOverrides,
} from "./ncaa-championships";

export const NCAA_NATIONAL_STORAGE_KEY = "cfb26-ncaa-national-v1";

let memory: NcaaTitleOverrides = EMPTY_TITLE_OVERRIDES;
let hydrated = false;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function loadFromStorage() {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(NCAA_NATIONAL_STORAGE_KEY);
    if (raw) memory = sanitizeTitleOverrides(JSON.parse(raw));
  } catch {
    memory = EMPTY_TITLE_OVERRIDES;
  }
}

function read(): NcaaTitleOverrides {
  if (typeof window !== "undefined" && !hydrated) {
    loadFromStorage();
    hydrated = true;
  }
  return memory;
}

function write(next: NcaaTitleOverrides) {
  memory = Object.keys(next).length > 0 ? next : EMPTY_TITLE_OVERRIDES;
  if (typeof window !== "undefined") {
    if (Object.keys(memory).length > 0) {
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
  const overrides = useSyncExternalStore(subscribe, read, () => EMPTY_TITLE_OVERRIDES);

  const setChampion = useCallback((sportId: string, year: string, raw: string) => {
    write(applyTitleOverride(read(), sportId, year, raw));
  }, []);

  const restoreChampion = useCallback((sportId: string, year: string) => {
    write(clearTitleOverride(read(), sportId, year));
  }, []);

  return { overrides, setChampion, restoreChampion };
}
