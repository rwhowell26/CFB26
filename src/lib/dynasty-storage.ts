"use client";

import { useCallback, useSyncExternalStore } from "react";
import { emptyDynasty, normalizeDynasty, type DynastyState } from "./dynasty";

export const DYNASTY_STORAGE_KEY = "cfb27-dynasty-v1";

let memory: DynastyState = emptyDynasty();
let hydrated = false;
const listeners = new Set<() => void>();
const serverSnapshot = emptyDynasty();

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(DYNASTY_STORAGE_KEY);
    if (raw) memory = normalizeDynasty(JSON.parse(raw));
  } catch {
    memory = emptyDynasty();
  }
}

function emit() {
  for (const listener of listeners) listener();
}

export function saveDynasty(next: DynastyState) {
  hydrate();
  memory = next;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(DYNASTY_STORAGE_KEY, JSON.stringify(next));
  }
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): DynastyState {
  hydrate();
  return memory;
}

function getServerSnapshot(): DynastyState {
  return serverSnapshot;
}

export function useDynastyStore(): [DynastyState, (recipe: (state: DynastyState) => DynastyState) => void] {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const update = useCallback((recipe: (state: DynastyState) => DynastyState) => {
    saveDynasty(recipe(getSnapshot()));
  }, []);
  return [state, update];
}
