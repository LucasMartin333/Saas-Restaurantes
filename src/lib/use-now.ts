"use client";

import { useSyncExternalStore } from "react";

let clock = 0;

function subscribe(onChange: () => void) {
  const id = window.setInterval(() => {
    clock = Date.now();
    onChange();
  }, 15000);
  return () => window.clearInterval(id);
}

function snapshot() {
  if (!clock) clock = Date.now();
  return clock;
}

export function useNow() {
  return useSyncExternalStore(subscribe, snapshot, () => 0);
}
