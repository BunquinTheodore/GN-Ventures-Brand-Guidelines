"use client";

import { useEffect, useRef, useState } from "react";
import type { RefObject, SyntheticEvent } from "react";
import { SectionShell } from "@/components/ui";
import { findSection } from "@/content/nav";
import { activeSection, SPY_MARGIN } from "@/lib/active-section";
import { glideTo } from "@/lib/glide";
import ChapterBook from "./ChapterBook";
import { loadChapter } from "./chapters";
import FormulaBar from "./FormulaBar";
import SheetGrid from "./SheetGrid";
import SheetTabs, { tabId } from "./SheetTabs";
import { useSheetSelection } from "./useSheetSelection";
import { cellKey, DETAIL_ID, parseHash } from "./selection";
import type { DepartmentId } from "./selection";

const LEAD =
  "Departments run left to right, the nine parts run top to bottom. Pick a tab or a cell and the full part opens below, in that department's own tokens.";

/** While a chapter is being read, that department is the "you are here" in the page navigation. */
function useChapterSpy(pane: RefObject<HTMLDivElement | null>, brand: DepartmentId): void {
  const [reading, setReading] = useState(false);

  useEffect(() => {
    const el = pane.current;
    if (!el) return;
    const observer = new IntersectionObserver((hits) => setReading(hits[hits.length - 1].isIntersecting), { rootMargin: SPY_MARGIN });
    observer.observe(el);
    return () => {
      observer.disconnect();
      activeSection.setChapter(null);
    };
  }, [pane]);

  useEffect(() => {
    activeSection.setChapter(reading ? brand : null);
  }, [reading, brand]);
}

/** Fetch a chapter as soon as someone points at its tab, column or cell, so the page is ready to turn. */
function prepare(e: SyntheticEvent) {
  const el = (e.target as Element).closest<HTMLElement>("[data-tab],[data-col],[data-cell]");
  const id = el?.dataset.tab ?? el?.dataset.col ?? el?.dataset.cell;
  const target = id ? parseHash(id) : null;
  if (target) loadChapter(target.brand).catch(() => undefined);
}

/**
 * One spreadsheet for the six departments: X axis is the department, Y axis is the part.
 * Select with the tabs, the headers or a cell. Deep links look like #academy-color.
 */
export default function DepartmentSheet() {
  const { cell, linked, select } = useSheetSelection();
  const pane = useRef<HTMLDivElement>(null);
  useChapterSpy(pane, cell.brand);

  /** Escape in the detail pane returns focus to the active sheet cell. */
  function onDetailKeyDown(e: React.KeyboardEvent) {
    if (e.key !== "Escape" || e.target !== e.currentTarget) return;
    document.querySelector<HTMLElement>(`[data-cell="${cellKey(cell)}"]`)?.focus();
  }

  return (
    <SectionShell
      id="departments"
      num={findSection("departments")?.num}
      eyebrow="Departments sheet"
      title="Every department, every part"
      lead={LEAD}
    >
      <div className="space-y-4" onPointerOver={prepare} onFocus={prepare}>
        <SheetTabs cell={cell} onSelect={select} />
        <FormulaBar cell={cell} />
        <SheetGrid cell={cell} onSelect={select} onEnter={() => glideTo([DETAIL_ID], { focus: true })} />
      </div>
      <div
        ref={pane}
        id={DETAIL_ID}
        role="tabpanel"
        aria-labelledby={tabId(cell.brand)}
        tabIndex={-1}
        onKeyDown={onDetailKeyDown}
        className="scroll-mt-24 outline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--lime)]"
      >
        <ChapterBook cell={cell} linked={linked} pane={pane} />
      </div>
    </SectionShell>
  );
}
