"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { loadChapter } from "@/components/sections/departments/chapters";
import { parseHash } from "@/components/sections/departments/selection";
import { FETCH_SECTION } from "@/lib/deferred";
import { glideTo, onGlideStart } from "@/lib/glide";
import { hashTarget } from "./hashTarget";

const scrollLocked = () =>
  [document.documentElement, document.body].some((el) => getComputedStyle(el).overflowY === "hidden");

/** Reloading or coming back to the page: the browser has put it where the visitor left it, so leave it there. */
function positionRestored(): boolean {
  const entry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  return entry?.type === "reload" || entry?.type === "back_forward";
}

/** Scroll to whatever the address points at: when the page opens, and for every link to a section. */
function useHashGlide(): void {
  useEffect(() => {
    const go = (instant: boolean) => {
      const target = hashTarget(window.location.hash);
      if (target) glideTo(target.ids, { section: target.section, instant, focus: !instant });
    };
    const onHash = (e: HashChangeEvent) => {
      // A real event with a state on it is Back or Forward, and the browser restores that position by itself.
      if (!e.isTrusted || !window.history.state) go(false);
    };
    if (!positionRestored()) go(true);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
}

/** Pointing at a link, or tabbing to it, fetches the code of the section it leads to. The click then finds it ready. */
function useFetchOnIntent(): void {
  useEffect(() => {
    const onIntent = (e: Event) => {
      const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href^="#"]');
      const target = link && hashTarget(link.hash);
      if (!target) return;
      const chapter = parseHash(link.hash);
      if (chapter) loadChapter(chapter.brand).catch(() => undefined);
      const section = document.querySelector(`[data-spy="${CSS.escape(target.ids[target.ids.length - 1])}"]`);
      section?.dispatchEvent(new Event(FETCH_SECTION));
    };
    const names = ["pointerover", "focusin"] as const;
    names.forEach((name) => document.addEventListener(name, onIntent, { passive: true }));
    return () => names.forEach((name) => document.removeEventListener(name, onIntent));
  }, []);
}

/**
 * Eased wheel and trackpad scrolling, and eased jumps for links to a section of this page.
 * Touch keeps native scrolling; reduced motion turns it all off.
 */
export function SmoothScroll() {
  const lenis = useRef<Lenis | null>(null);
  const pathname = usePathname();
  useHashGlide();
  useFetchOnIntent();

  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const start = () => {
      lenis.current?.destroy();
      lenis.current = query.matches
        ? null
        : new Lenis({
            autoRaf: true,
            lerp: 0.1,
            allowNestedScroll: true,
            // Menus and dialogs lock the page with overflow hidden; Lenis would scroll right past that.
            virtualScroll: () => !scrollLocked(),
          });
    };
    start();
    query.addEventListener("change", start);
    onGlideStart(() => lenis.current?.scrollTo(window.scrollY, { immediate: true, force: true }));

    // Capture phase on window runs before React, so Next's Link sees the click as handled.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
      if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || url.pathname !== location.pathname || !hashTarget(url.hash)) return;
      e.preventDefault();
      // pushState changes the address without the browser's own jump. It also skips the event, so send that ourselves.
      if (url.hash !== location.hash) history.pushState(history.state, "", url.hash);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    };
    window.addEventListener("click", onClick, true);

    return () => {
      query.removeEventListener("change", start);
      window.removeEventListener("click", onClick, true);
      lenis.current?.destroy();
      lenis.current = null;
    };
  }, []);

  // A clicked page opens at its top. Back/forward keeps the restored position.
  const popped = useRef(false);
  const firstLoad = useRef(true);
  useEffect(() => {
    const onPop = () => (popped.current = true);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    const keep = firstLoad.current || popped.current;
    firstLoad.current = false;
    popped.current = false;
    // stop() cancels in-flight momentum; scrollTo alone returns early when its target already matches.
    lenis.current?.stop();
    const target = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
    if (!keep && target) target.scrollIntoView();
    // Also resets Lenis's own scroll target, or leftover momentum drags the new page down.
    const top = keep || target ? window.scrollY : 0;
    if (!keep && !target) window.scrollTo(0, 0);
    lenis.current?.resize();
    lenis.current?.start();
    lenis.current?.scrollTo(top, { immediate: true, force: true });
  }, [pathname]);

  return null;
}
