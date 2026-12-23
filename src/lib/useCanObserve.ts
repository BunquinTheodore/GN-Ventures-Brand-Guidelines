"use client";

import { useSyncExternalStore } from "react";

const never = () => () => undefined;
const canObserve = () => typeof IntersectionObserver !== "undefined";

/** False only in a browser that cannot tell when something nears the screen. Load things right away there. */
export function useCanObserve(): boolean {
  return useSyncExternalStore(never, canObserve, () => true);
}
