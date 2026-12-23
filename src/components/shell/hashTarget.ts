import { DETAIL_ID, parseHash } from "@/components/sections/departments/selection";
import { findSection } from "@/content/nav";

export interface HashTarget {
  /** Elements to scroll to, best first. Several, because a chapter only exists once its sheet has loaded. */
  readonly ids: readonly string[];
  /** Entry in the navigation this address belongs to. */
  readonly section?: string;
}

/** What an address fragment points at: a department chapter ("#academy", "#academy-color"), a section, or nothing. */
export function hashTarget(hash: string): HashTarget | null {
  const raw = hash.replace(/^#/, "");
  if (!raw) return null;
  const cell = parseHash(hash);
  if (cell) return { ids: [DETAIL_ID, "departments"], section: cell.brand };
  let id = raw;
  try {
    id = decodeURIComponent(raw);
  } catch {
    // Malformed escape: use the raw fragment.
  }
  return document.getElementById(id) ? { ids: [id], section: findSection(id)?.id } : null;
}
