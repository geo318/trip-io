"use client";

import { useSyncExternalStore } from "react";

// Tailwind's `lg`, where the wide layouts begin.
const WIDE = "(min-width: 1024px)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(WIDE);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/**
 * What only the wide layout has, mounted only there. CSS can hide a map on a
 * phone, but a hidden map is still built, and a map load is billed. The server
 * cannot know the width, so it draws nothing and the browser adds it.
 */
export function WideOnly({ children }: { children: React.ReactNode }) {
  const wide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
  return wide ? children : null;
}
