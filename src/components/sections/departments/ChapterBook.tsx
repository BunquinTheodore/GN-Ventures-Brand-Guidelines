"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { Button } from "@/components/ui";
import { BRANDS } from "@/content/brands";
import { prefersReducedMotion } from "@/lib/motion";
import { loadChapter } from "./chapters";
import type { ChapterComponent } from "./chapters";
import { DEPARTMENTS } from "./selection";
import type { CellRef, DepartmentId } from "./selection";

interface Page {
  readonly cell: CellRef;
  readonly Chapter: ChapterComponent;
}

interface Turn {
  readonly page: Page;
  readonly direction: "forward" | "back";
  /** How far the visitor had read into the old page, so it leaves from exactly where it was. */
  readonly top: number;
}

interface ChapterBookProps {
  readonly cell: CellRef;
  readonly linked: boolean;
  readonly pane: RefObject<HTMLDivElement | null>;
}

/** Faster than this and the visitor is flicking through: show each chapter at once. */
const FLICKING_MS = 500;
/** Most chapters are there within this time. Say that one is loading only when it takes longer. */
const SLOW_MS = 250;
const MIN_VISIBLE_PX = 60;

function onScreen(rect: DOMRect): boolean {
  return rect.top < window.innerHeight - MIN_VISIBLE_PX && rect.bottom > MIN_VISIBLE_PX;
}

/** With a link the new chapter starts at its top. Go there now and leave the old page hanging where it was. */
function startAtTop(pane: HTMLElement): number {
  const past = pane.getBoundingClientRect().top - (Number.parseFloat(getComputedStyle(pane).scrollMarginTop) || 0);
  if (past >= 0) return 0;
  window.scrollBy({ top: past, behavior: "instant" });
  return past;
}

/**
 * The open chapter. Another department turns the page: the old chapter slides off, in the order of the
 * tabs, and the new one lies underneath in its own colors. Another part of the same department just changes.
 * The old chapter stays up until the new one has loaded, so there is never an empty frame in between.
 */
export default function ChapterBook({ cell, linked, pane }: ChapterBookProps) {
  const [page, setPage] = useState<Page | null>(null);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [slow, setSlow] = useState(false);
  const [failed, setFailed] = useState<DepartmentId | null>(null);
  const [attempt, setAttempt] = useState(0);
  const shown = useRef<Page | null>(null);
  const turnedAt = useRef(0);

  const open = useCallback(
    (next: Page | null, viaLink: boolean) => {
      const old = shown.current;
      shown.current = next;
      setPage(next);
      if (next && old?.cell.brand === next.cell.brand) return;
      const flicking = performance.now() - turnedAt.current < FLICKING_MS;
      turnedAt.current = performance.now();
      const el = pane.current;
      if (!old || !next || !el || flicking || prefersReducedMotion() || !onScreen(el.getBoundingClientRect())) {
        setTurn(null);
        return;
      }
      const later = DEPARTMENTS.indexOf(next.cell.brand) > DEPARTMENTS.indexOf(old.cell.brand);
      setTurn({ page: old, direction: later ? "forward" : "back", top: viaLink ? startAtTop(el) : 0 });
    },
    [pane],
  );

  useEffect(() => {
    let live = true;
    const timer = window.setTimeout(() => setSlow(true), SLOW_MS);
    const settle = (next: Page | null) => {
      if (!live) return;
      window.clearTimeout(timer);
      setSlow(false);
      setFailed(next ? null : cell.brand);
      open(next, linked);
    };
    loadChapter(cell.brand).then(
      (Chapter) => settle({ cell, Chapter }),
      () => settle(null),
    );
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [cell, linked, attempt, open]);

  function retry() {
    setFailed(null);
    setAttempt((n) => n + 1);
  }

  const { name } = BRANDS[cell.brand];
  const layers = [turn && { ...turn.page, leaving: turn }, page && { ...page, leaving: null }].filter((l) => l !== null);
  return (
    <div className="dsheet-book" data-turning={turn?.direction} data-slow={slow || undefined} aria-busy={slow}>
      <p role="status" className="sr-only">{slow ? `Loading ${name}` : ""}</p>
      {layers.map(({ cell: { brand, part }, Chapter, leaving }) => (
        <div
          key={brand}
          className="dsheet-page"
          data-leaving={leaving ? true : undefined}
          inert={leaving !== null}
          style={leaving ? { top: leaving.top } : undefined}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) setTurn(null);
          }}
        >
          <Chapter onlyPart={part} />
        </div>
      ))}
      {page ? null : (
        <div className="gn-glass grid min-h-[24rem] place-content-center justify-items-center gap-5 p-6 text-center">
          {failed === cell.brand ? (
            <>
              <p role="alert" className="text-base text-[var(--fog)]">
                The {name} chapter did not load. Check your connection, then try again.
              </p>
              <Button variant="secondary" onClick={retry}>Try again</Button>
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}
