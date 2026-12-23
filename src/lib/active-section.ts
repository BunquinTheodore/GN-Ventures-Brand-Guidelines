import { findSection } from "@/content/nav";
import type { BrandId } from "@/content/types";

type Listener = (id: string) => void;

/** A thin band near the top of the viewport decides which section is "current". */
export const SPY_MARGIN = "-14% 0px -72% 0px";

const FIRST_SECTION = "essence";
/** The sheet section. While one of its department chapters is being read, that department is the current section. */
const SHEET_SECTION = "departments";

let section = FIRST_SECTION;
let chapter: string | null = null;
/** Set while a clicked link scrolls to its target, so the marker goes there once instead of visiting every stop. */
let held: string | null = null;
let current = FIRST_SECTION;
const listeners = new Set<Listener>();

function publish(): void {
  const next = held ?? (section === SHEET_SECTION && chapter ? chapter : section);
  if (next === current) return;
  current = next;
  listeners.forEach((fn) => fn(next));
}

/** Tiny external store for the scroll-spy section id. Safe on the server (no DOM access). */
export const activeSection = {
  get(): string {
    return current;
  },
  subscribe(fn: Listener): () => void {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  set(id: string): void {
    section = id;
    publish();
  },
  /** The department whose chapter is on screen, or null when none is. */
  setChapter(id: string | null): void {
    chapter = id;
    publish();
  },
  hold(id: string): void {
    held = id;
    publish();
  },
  release(): void {
    if (held === null) return;
    held = null;
    publish();
  },
};

/** Which brand a section belongs to (drives tinting). Unknown ids fall back to the umbrella. */
export function brandForSection(id: string): BrandId {
  return findSection(id)?.brand ?? "ventures";
}
