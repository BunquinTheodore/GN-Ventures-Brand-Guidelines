/** Sections load on demand (components/ui/Deferred). With these, a link can have its target ready before the page moves. */

/** Sent to a waiting section: fetch your code, someone is about to come. */
export const FETCH_SECTION = "gn:fetch-section";
/** Sent to a waiting section: go on the page now. */
export const MOUNT_SECTION = "gn:mount-section";

export function isWaiting(el: HTMLElement): boolean {
  return el.dataset.deferred === "pending";
}

/** Sections still waiting between two positions on the page. */
export function waitingBetween(from: number, to: number): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[data-deferred="pending"]')].filter((el) => {
    const top = el.getBoundingClientRect().top + window.scrollY;
    return top < to && top + el.offsetHeight > from;
  });
}
