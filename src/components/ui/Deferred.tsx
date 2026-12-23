"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ComponentType, CSSProperties } from "react";
import { FETCH_SECTION, MOUNT_SECTION } from "@/lib/deferred";
import { useCanObserve } from "@/lib/useCanObserve";
import SectionShell from "./SectionShell";

type SectionLoader = () => Promise<{ readonly default: ComponentType }>;

export interface DeferredProps {
  readonly id: string;
  readonly num?: string;
  readonly eyebrow: string;
  readonly title: string;
  /** Measured section heights in px at 375, 640, 768, 1024, 1280 and 1536 wide (Tailwind base, sm, md, lg, xl, 2xl). */
  readonly heights: readonly number[];
  readonly load: SectionLoader;
}

/** Real content mounts this far before it enters the viewport; its code is fetched a couple of screens earlier. */
const MOUNT_MARGIN = "1200px 0px";
const PREFETCH_MARGIN = "2600px 0px";
const RETRY_DELAY_MS = 3000;
const MAX_RETRIES = 3;
const SCROLL_TOLERANCE_PX = 2;

/** Placeholder height classes, one per breakpoint (literal strings so Tailwind generates them). */
const HEIGHT_CLASSES =
  "h-[var(--dh0)] sm:h-[var(--dh1)] md:h-[var(--dh2)] lg:h-[var(--dh3)] xl:h-[var(--dh4)] 2xl:h-[var(--dh5)] overflow-hidden";

interface SwapState {
  readonly rect: DOMRect;
  /** The placeholder held the keyboard focus (a link just jumped to it), so the real section has to take it over. */
  readonly focused: boolean;
}

const loadedComponents = new Map<string, ComponentType>();

/** Browsers without scroll anchoring (Safari) need a manual shift when a section above the viewport swaps its placeholder. */
function lacksScrollAnchoring(): boolean {
  return typeof CSS !== "undefined" && typeof CSS.supports === "function" && !CSS.supports("overflow-anchor", "auto");
}

function heightVars(heights: readonly number[]): CSSProperties {
  const vars: Record<string, string> = {};
  heights.forEach((h, i) => {
    vars[`--dh${i}`] = `${h}px`;
  });
  return vars as CSSProperties;
}

/**
 * Below-the-fold section wrapper. The server renders (and the client first renders) a cheap
 * placeholder: the real section header at the measured height, so the page keeps its true length and
 * anchors land correctly. Only the section-level heading is in the server HTML; body copy, h3s and
 * tables appear once the section mounts, and the placeholder is not a landmark. The real section mounts
 * when it is within ~1200px of the viewport, or when a link to it is used (see lib/glide), and then
 * stays mounted. The wrapper element is stable, so scroll-spy observes it through data-spy.
 */
export default function Deferred({ id, num, eyebrow, title, heights, load }: DeferredProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [Section, setSection] = useState<ComponentType | null>(() => loadedComponents.get(id) ?? null);
  const [attempt, setAttempt] = useState(0);
  const loaderRef = useRef(load);
  const beforeSwap = useRef<SwapState | null>(null);
  const canObserve = useCanObserve();
  const wanted = near || !canObserve;

  useEffect(() => {
    const el = wrapperRef.current;
    if (wanted || !el) return;
    const mount = () => setNear(true);
    const fetchCode = () => {
      loaderRef.current().catch(() => undefined);
    };
    const mountObserver = new IntersectionObserver(
      (hits) => {
        if (hits.some((h) => h.isIntersecting)) mount();
      },
      { rootMargin: MOUNT_MARGIN },
    );
    const prefetchObserver = new IntersectionObserver(
      (hits) => {
        if (!hits.some((h) => h.isIntersecting)) return;
        fetchCode();
        prefetchObserver.disconnect();
      },
      { rootMargin: PREFETCH_MARGIN },
    );
    mountObserver.observe(el);
    prefetchObserver.observe(el);
    el.addEventListener(MOUNT_SECTION, mount);
    el.addEventListener(FETCH_SECTION, fetchCode);
    return () => {
      mountObserver.disconnect();
      prefetchObserver.disconnect();
      el.removeEventListener(MOUNT_SECTION, mount);
      el.removeEventListener(FETCH_SECTION, fetchCode);
    };
  }, [wanted]);

  useEffect(() => {
    if (!wanted || Section) return;
    let live = true;
    let retry: number | undefined;
    loaderRef.current().then(
      (mod) => {
        if (!live) return;
        loadedComponents.set(id, mod.default);
        const el = wrapperRef.current;
        beforeSwap.current = el && { rect: el.getBoundingClientRect(), focused: el.contains(document.activeElement) };
        setSection(() => mod.default);
      },
      () => {
        if (live && attempt < MAX_RETRIES) retry = window.setTimeout(() => setAttempt((n) => n + 1), RETRY_DELAY_MS);
      },
    );
    return () => {
      live = false;
      window.clearTimeout(retry);
    };
  }, [wanted, Section, id, attempt]);

  useLayoutEffect(() => {
    const before = beforeSwap.current;
    beforeSwap.current = null;
    const el = wrapperRef.current;
    if (!Section || !before || !el) return;
    if (before.focused) {
      const section = el.firstElementChild as HTMLElement | null;
      if (section) {
        section.tabIndex = -1;
        section.focus({ preventScroll: true });
      }
    }
    // A section that swaps in entirely above the viewport would push everything down by (real - placeholder) height.
    if (before.rect.bottom > 0 || !lacksScrollAnchoring()) return;
    const delta = el.getBoundingClientRect().height - before.rect.height;
    if (Math.abs(delta) > SCROLL_TOLERANCE_PX) window.scrollBy({ top: delta, behavior: "instant" });
  }, [Section]);

  return (
    <div ref={wrapperRef} data-spy={id} data-deferred={Section ? "mounted" : "pending"} style={Section ? undefined : heightVars(heights)}>
      {Section ? <Section /> : <SectionShell id={id} num={num} eyebrow={eyebrow} title={title} className={HEIGHT_CLASSES} placeholder />}
    </div>
  );
}
