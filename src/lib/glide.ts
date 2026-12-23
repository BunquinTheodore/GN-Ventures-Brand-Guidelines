import { activeSection } from "./active-section";
import { isWaiting, MOUNT_SECTION, waitingBetween } from "./deferred";
import { prefersReducedMotion } from "./motion";

/** Beyond this many screens the middle is skipped: twenty sections flying past explain nothing, and each would have to load. */
const FAR_SCREENS = 2.5;
const RUN_UP_SCREENS = 0.6;
const EASE_PER_SECOND = 9;
const MAX_FRAME_S = 0.05;
const ARRIVED_PX = 1;
/** Sections load as they come near and can push the target along, so keep aiming until it has held still this long. */
const STILL_MS = 600;
const GIVE_UP_MS = 6000;
/** Stay on the current screen this long at most while the target loads. After that go anyway: its heading is there. */
const HOLD_MS = 450;
const USER_INPUT = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

export interface GlideOptions {
  /** Section the navigation points at from the first frame, instead of every section passed on the way. */
  readonly section?: string;
  /** Jump without easing, for a link that was already in the address when the page opened. */
  readonly instant?: boolean;
  /** Move keyboard focus to the target. */
  readonly focus?: boolean;
}

let stop: (() => void) | null = null;
let settleWheel: () => void = () => undefined;

/** The smooth wheel scroller hands in how to end its own momentum, so the two never pull against each other. */
export function onGlideStart(settle: () => void): void {
  settleWheel = settle;
}

function restingTop(el: HTMLElement): number {
  const margin = Number.parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  const limit = document.documentElement.scrollHeight - window.innerHeight;
  return Math.min(Math.max(window.scrollY + el.getBoundingClientRect().top - margin, 0), limit);
}

function moveFocus(el: HTMLElement): void {
  if (!el.hasAttribute("tabindex")) el.tabIndex = -1;
  el.focus({ preventScroll: true });
}

const jump = (top: number) => window.scrollTo({ top, behavior: "instant" });

/**
 * Scroll to the first of `ids` that is on the page and stay on it while the sections around it load.
 * Any input from the visitor ends it. With reduced motion it is a plain jump.
 */
export function glideTo(ids: readonly string[], { section, instant = false, focus = false }: GlideOptions = {}): void {
  stop?.();
  const find = () => ids.map((id) => document.getElementById(id)).find((el) => el !== null) ?? null;
  const first = find();
  if (!first) return;

  settleWheel();
  if (section) activeSection.hold(section);
  if (focus) moveFocus(first);

  const plain = instant || prefersReducedMotion();
  const screen = window.innerHeight;
  const landing = restingTop(first);
  const loading = instant ? [] : waitingBetween(landing - RUN_UP_SCREENS * screen, landing + (1 + RUN_UP_SCREENS) * screen);
  loading.forEach((section) => section.dispatchEvent(new Event(MOUNT_SECTION)));

  const started = performance.now();
  let moving = false;
  let last = started;
  let arrivedAt = 0;
  let frame = 0;

  const end = () => {
    window.cancelAnimationFrame(frame);
    USER_INPUT.forEach((name) => window.removeEventListener(name, end));
    stop = null;
    activeSection.release();
  };

  const step = (now: number) => {
    const el = find();
    if (el && (moving || now - started > HOLD_MS || !loading.some(isWaiting))) {
      let left = restingTop(el) - window.scrollY;
      if (!plain && !moving && Math.abs(left) > FAR_SCREENS * screen) {
        const runUp = Math.sign(left) * RUN_UP_SCREENS * screen;
        jump(window.scrollY + left - runUp);
        left = runUp;
      }
      moving = true;
      if (Math.abs(left) <= ARRIVED_PX) {
        // Standing in for a target that has not loaded yet is not an arrival.
        if (el.id === ids[0]) arrivedAt ||= now;
      } else {
        arrivedAt = 0;
        const eased = left * (1 - Math.exp(-EASE_PER_SECOND * Math.min((now - last) / 1000, MAX_FRAME_S)));
        // Browsers round the scroll position, so a step below one pixel would never get there.
        jump(window.scrollY + (plain ? left : Math.sign(left) * Math.max(Math.abs(eased), 1)));
      }
    }
    last = now;
    if ((arrivedAt && now - arrivedAt > STILL_MS) || now - started > GIVE_UP_MS) {
      end();
      return;
    }
    frame = window.requestAnimationFrame(step);
  };

  stop = end;
  USER_INPUT.forEach((name) => window.addEventListener(name, end, { passive: true }));
  frame = window.requestAnimationFrame(step);
}
