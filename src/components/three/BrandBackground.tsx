'use client';

import { useEffect, useRef, useState } from 'react';
import { activeSection, brandForSection } from '@/lib/active-section';
import { departmentIndex } from '@/lib/three/departments';
import { createBackgroundScene, type BackgroundInput } from '@/lib/three/backgroundScene';
import { scrollProgress } from '@/lib/three/math';
import { BACKGROUND_DPR, BACKGROUND_DPR_LOW, BACKGROUND_FPS, createStage } from '@/lib/three/renderer';
import { prefersReducedMotion } from '@/lib/motion';
import { isWebGLSupported } from '@/lib/three/webgl';
import { cn } from '@/lib/utils';

/** Static underlay: shown before the canvas fades in and when WebGL is missing. */
const FALLBACK_BACKGROUND =
  'radial-gradient(ellipse at 50% 38%, color-mix(in srgb, var(--brand-accent, #C6F24E) 9%, transparent), transparent 62%)';
/** Soft vignette over the canvas so copy in the middle of the page stays readable. */
const VIGNETTE = 'radial-gradient(ellipse at 50% 45%, transparent 35%, rgba(0, 0, 0, 0.42) 100%)';

const NARROW_QUERY = '(max-width: 820px)';
const LOW_CORE_COUNT = 4;

/** 0.75 on narrow or low-core devices, otherwise 1. The canvas hides behind blurred glass. */
function backgroundPixelRatio(): number {
  try {
    const lowPower = (navigator.hardwareConcurrency || 8) <= LOW_CORE_COUNT;
    return lowPower || window.matchMedia(NARROW_QUERY).matches ? BACKGROUND_DPR_LOW : BACKGROUND_DPR;
  } catch {
    return BACKGROUND_DPR;
  }
}

/** Beside the hero text the system turns in the gap in front of the logo plate, not behind the words. */
function heroShift(): number {
  const plate = document.querySelector('[data-hero-plate]')?.getBoundingClientRect();
  const middle = window.innerWidth / 2;
  return plate && plate.left > middle ? plate.left - middle : 0;
}

function sectionToIndex(id: string): number {
  return departmentIndex(brandForSection(id));
}

/**
 * Fixed full-viewport WebGL background: an orbital "venture system". A lime GN
 * core is circled by six department bodies on tilted elliptical orbits with
 * fading trails, over a sparse depth-layered starfield. Scroll drives a camera
 * dolly and roll, the pointer adds parallax, and the active section eases the
 * camera toward its department. Renders one static frame under reduced motion.
 */
export default function BrandBackground() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [atTop, setAtTop] = useState(true);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !isWebGLSupported()) return;
    const reduced = prefersReducedMotion();
    const pixelRatio = backgroundPixelRatio();
    const background = createBackgroundScene(pixelRatio);
    let input: Omit<BackgroundInput, 'scroll' | 'shift'> = { pointerX: 0, pointerY: 0 };

    // Cached so the frame loop never reads layout (scrollHeight forces a reflow on a big DOM).
    let scrollY = window.scrollY;
    let viewportHeight = window.innerHeight;
    let documentHeight = document.documentElement.scrollHeight;
    let shift = heroShift();
    const readScroll = (): number => scrollProgress(scrollY, viewportHeight, documentHeight);
    const isAtTop = (): boolean => scrollY < viewportHeight / 2;
    const onScroll = (): void => {
      scrollY = window.scrollY;
      setAtTop(isAtTop());
    };
    const measure = (): void => {
      viewportHeight = window.innerHeight;
      documentHeight = document.documentElement.scrollHeight;
      shift = heroShift();
    };
    const sizeObserver = new ResizeObserver(measure);
    sizeObserver.observe(document.body);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure, { passive: true });

    const stage = createStage({
      container: host,
      antialias: false,
      pixelRatio,
      powerPreference: 'low-power',
      maxFps: BACKGROUND_FPS,
      pauseOnScroll: true,
      reducedMotion: reduced,
      onResize: (width, height) => background.resize(width, height, pixelRatio),
      onFrame: (dt, elapsed) => background.update(dt, elapsed, { ...input, scroll: readScroll(), shift: isAtTop() ? shift : 0 }),
      render: (renderer) => renderer.render(background.scene, background.camera),
    });
    if (!stage) {
      sizeObserver.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      background.dispose();
      return;
    }

    const applySection = (id: string): void => {
      background.setActive(sectionToIndex(id));
      if (reduced) stage.requestRender();
    };
    applySection(activeSection.get());
    const unsubscribe = activeSection.subscribe(applySection);

    const onPointer = (event: PointerEvent): void => {
      input = {
        ...input,
        pointerX: (event.clientX / window.innerWidth) * 2 - 1,
        pointerY: -((event.clientY / window.innerHeight) * 2 - 1),
      };
    };
    if (!reduced) window.addEventListener('pointermove', onPointer, { passive: true });
    const frame = requestAnimationFrame(() => {
      setAtTop(isAtTop());
      setReady(true);
    });

    return () => {
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      window.removeEventListener('pointermove', onPointer);
      unsubscribe();
      stage.dispose();
      background.dispose();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0"
      style={{ zIndex: -1, background: FALLBACK_BACKGROUND }}
    >
      <div
        ref={hostRef}
        // Bright only where nothing is written over it. Behind text it stays faint enough to read.
        className={cn(
          'absolute inset-0 transition-opacity duration-1000 motion-reduce:transition-none',
          !ready ? 'opacity-0' : atTop ? 'opacity-35 lg:opacity-90' : 'opacity-30',
        )}
      />
      <div className="absolute inset-0" style={{ background: VIGNETTE }} />
    </div>
  );
}
