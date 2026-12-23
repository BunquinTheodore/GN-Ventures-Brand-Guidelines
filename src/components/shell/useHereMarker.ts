"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";
import { prefersReducedMotion } from "@/lib/motion";

/** The list re-centers once the marker is this close to its edge, so the next few sections stay visible. */
const EDGE_PX = 132;

/** Keep the current row in view inside its own scroll box. Never touches the page scroll. */
function follow(list: HTMLElement, row: HTMLElement): void {
  const box = list.parentElement;
  if (!box) return;
  const top = row.getBoundingClientRect().top - box.getBoundingClientRect().top;
  // Someone pointing at the list is choosing from it: only move it when the row is out of sight.
  const edge = box.matches(":hover") ? 0 : EDGE_PX;
  if (top >= edge && top + row.offsetHeight <= box.clientHeight - edge) return;
  const still = prefersReducedMotion() || list.closest("[inert]") !== null;
  box.scrollTo({ top: box.scrollTop + top - (box.clientHeight - row.offsetHeight) / 2, behavior: still ? "instant" : "smooth" });
}

/**
 * Places the one "you are here" marker on the row marked data-here. It slides when the section changes,
 * and simply stays with its row when the list itself changes shape (`layout`).
 */
export function useHereMarker(current: string, layout: unknown): {
  readonly list: RefObject<HTMLElement | null>;
  readonly marker: RefObject<HTMLSpanElement | null>;
} {
  const list = useRef<HTMLElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const last = useRef<string | null>(null);

  useLayoutEffect(() => {
    const row = list.current?.querySelector<HTMLElement>("[data-here]");
    const el = marker.current;
    if (!list.current || !row || !el) return;
    const slide = last.current !== null && last.current !== current;
    last.current = current;
    el.dataset.slide = String(slide);
    el.style.transform = `translateY(${row.offsetTop}px)`;
    el.style.setProperty("--here", row.dataset.here ?? "");
    follow(list.current, row);
  }, [current, layout]);

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      const row = el.querySelector<HTMLElement>("[data-here]");
      if (!row || !marker.current) return;
      const next = `translateY(${row.offsetTop}px)`;
      if (marker.current.style.transform === next) return;
      marker.current.dataset.slide = "false";
      marker.current.style.transform = next;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { list, marker };
}
