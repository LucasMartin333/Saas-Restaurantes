"use client";

import { useCallback, useSyncExternalStore } from "react";
import { reducer, type Action } from "@/lib/reducer";
import { buildSeed } from "@/lib/seed";
import type { RestaurantState } from "@/lib/types";

const KEY = "orilla-el-muelle-v1";
const CHANGE = "orilla-cache";

let memory: RestaurantState | null = null;

function parseCache(raw: string): RestaurantState | null {
  try {
    const data = JSON.parse(raw) as RestaurantState;
    if (data.version !== 1 || !Array.isArray(data.tables) || !Array.isArray(data.orders) || !Array.isArray(data.menu)) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

function publish(next: RestaurantState) {
  memory = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(CHANGE));
}

function ensure() {
  if (memory) return memory;
  const cached = localStorage.getItem(KEY);
  memory = (cached && parseCache(cached)) || buildSeed();
  localStorage.setItem(KEY, JSON.stringify(memory));
  return memory;
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY || !event.newValue) return;
    const next = parseCache(event.newValue);
    if (!next) return;
    memory = next;
    onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE, onChange);
  };
}

export function RestaurantProvider({ children }: { children: React.ReactNode }) {
  return children;
}

export function useRestaurant() {
  const state = useSyncExternalStore(subscribe, ensure, () => null);
  const dispatch = useCallback((action: Action) => {
    publish(reducer(ensure(), action));
  }, []);
  const reset = useCallback(() => {
    publish(buildSeed());
  }, []);
  return { ready: state !== null, state, dispatch, reset };
}
