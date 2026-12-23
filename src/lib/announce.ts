type Listener = (text: string) => void;

const listeners = new Set<Listener>();
let timer: ReturnType<typeof setTimeout> | undefined;
/** Long enough for a screen reader to notice the text was cleared, so the same words are read out again. */
const GAP_MS = 60;

const say = (text: string) => listeners.forEach((fn) => fn(text));

/** Tell screen reader users what sighted users see change in place. Spoken by the Announcer in the page frame. */
export function announce(text: string): void {
  clearTimeout(timer);
  say("");
  timer = setTimeout(() => say(text), GAP_MS);
}

export function onAnnounce(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
