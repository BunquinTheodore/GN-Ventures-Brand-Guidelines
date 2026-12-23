"use client";

import { useCallback, useEffect, useState } from "react";
import { cellHash, DEFAULT_CELL, parseHash } from "./selection";
import type { CellRef } from "./selection";

export interface SheetSelection {
  readonly cell: CellRef;
  /** The cell came from a link or the address, so the page scrolls to the detail pane (see SmoothScroll). */
  readonly linked: boolean;
  /** Select a cell from user input: updates the URL fragment without a scroll jump. */
  readonly select: (next: CellRef) => void;
}

/**
 * Selected cell state. The first render uses media/essence. On mount and on hashchange a fragment
 * of the form "#brand" or "#brand-part" selects that cell.
 */
export function useSheetSelection(): SheetSelection {
  const [selection, setSelection] = useState({ cell: DEFAULT_CELL, linked: false });

  useEffect(() => {
    const apply = () => {
      const target = parseHash(window.location.hash);
      if (target) setSelection({ cell: target, linked: true });
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, []);

  const select = useCallback((next: CellRef) => {
    setSelection({ cell: next, linked: false });
    try {
      window.history.replaceState(null, "", cellHash(next));
    } catch {
      // History can be unavailable in sandboxed frames; the selection still works without the URL.
    }
  }, []);

  return { ...selection, select };
}
