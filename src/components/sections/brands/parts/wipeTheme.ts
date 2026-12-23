import { prefersReducedMotion } from "@/lib/motion";

/** A little longer than the dsheet-wipe animation in globals.css. */
const GONE_MS = 520;
/** A copy that keeps these would steal links, scroll positions or the checked radio from the real page. */
const IDENTITY = ["id", "name", "data-chapter-part"] as const;

/**
 * Call this right before a chapter changes its look. A still copy of the old look stays on top and is wiped off,
 * with the logo's colors on the edge. The words underneath do not move, so readers keep their place.
 */
export function wipeTheme(chapter: HTMLElement, direction: "forward" | "back"): void {
  const book = chapter.parentElement;
  if (!book || prefersReducedMotion()) return;
  const rect = chapter.getBoundingClientRect();
  if (rect.bottom <= 0 || rect.top >= window.innerHeight) return;
  book.querySelector(":scope > .dsheet-wipe")?.remove();

  const copy = chapter.cloneNode(true) as HTMLElement;
  const real = chapter.querySelectorAll("*");
  const layer = document.createElement("div");
  layer.className = "dsheet-wipe";
  layer.dataset.to = direction;
  layer.inert = true;
  layer.append(copy);
  for (const el of [copy, ...copy.querySelectorAll("[id],[name],[data-chapter-part]")]) {
    for (const attribute of IDENTITY) el.removeAttribute(attribute);
  }
  book.append(layer);
  copy.querySelectorAll("*").forEach((el, i) => {
    if (real[i].scrollLeft > 0) el.scrollLeft = real[i].scrollLeft;
  });
  window.setTimeout(() => layer.remove(), GONE_MS);
}
