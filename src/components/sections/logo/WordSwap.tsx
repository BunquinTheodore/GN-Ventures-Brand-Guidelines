"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { getAsset } from "@/content/assets";
import { BRANDS } from "@/content/brands";
import { prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

const FAMILY = ["ventures", "media", "academy", "club", "labs"] as const;
type Member = (typeof FAMILY)[number];

/** One word at a time, once round and home again: under four seconds, then it waits to be picked. */
const STEP_MS = 760;
const BAR_PX = 100;

function Badge({ id, className, ...data }: { readonly id: Member; readonly className: string; readonly "data-at"?: string; readonly "data-wipe"?: boolean }) {
  const file = getAsset(`${id}-badge-svg`);
  if (!file) return null;
  return (
    <Image
      {...data}
      src={file.file}
      alt=""
      width={file.width ?? 1834}
      height={file.height ?? 1345}
      unoptimized
      draggable={false}
      className={cn("h-auto w-full select-none", className)}
    />
  );
}

/**
 * The five GN logos shown as what they are: one drawing. The frame and the gn are a single picture that never
 * changes; picking a department wipes in its word, the way the loading screen writes it.
 */
export default function WordSwap() {
  const [word, setWord] = useState<{ readonly now: Member; readonly before: Member | null }>({ now: "ventures", before: null });
  const group = useId();
  const plate = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const timer = useRef(0);

  const show = useCallback((next: Member) => setWord((w) => (w.now === next ? w : { now: next, before: w.now })), []);
  const stop = useCallback(() => window.clearInterval(timer.current), []);

  useEffect(() => {
    const el = plate.current;
    if (!el || typeof IntersectionObserver === "undefined" || prefersReducedMotion()) return;
    let started = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          stop();
          return;
        }
        if (started) return;
        started = true;
        let step = 0;
        timer.current = window.setInterval(() => {
          step += 1;
          show(FAMILY[step % FAMILY.length]);
          if (step === FAMILY.length) stop();
        }, STEP_MS);
      },
      { threshold: 0.7 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [show, stop]);

  useEffect(() => {
    const labels = row.current;
    if (!labels) return;
    const place = () => {
      const label = labels.querySelector<HTMLElement>("[data-on=true]");
      if (!label || !bar.current) return;
      bar.current.style.transform = `translate(${label.offsetLeft}px, ${label.offsetTop + label.offsetHeight - 3}px) scaleX(${label.offsetWidth / BAR_PX})`;
    };
    place();
    const resize = new ResizeObserver(place);
    resize.observe(labels);
    return () => resize.disconnect();
  }, [word.now]);

  return (
    <div>
      <div
        ref={plate}
        role="img"
        aria-label={`${BRANDS[word.now].name} logo`}
        className="rounded-[var(--b-radius)] bg-black p-6 sm:p-10"
      >
        <div className="relative mx-auto max-w-[26rem]">
          <Badge id="ventures" className="block" />
          {word.before !== null && <span key={word.now} aria-hidden="true" className="gn-word" data-at="gap" data-wipe />}
          {FAMILY.map((id) => (
            <Badge
              key={id}
              id={id}
              className="gn-word"
              data-at={id === word.now ? "top" : id === word.before ? "under" : undefined}
              data-wipe={id === word.now && word.before !== null ? true : undefined}
            />
          ))}
        </div>
      </div>
      <fieldset className="m-0 mt-3 min-w-0 border-0 p-0" onPointerDown={stop} onKeyDown={stop}>
        <legend className="sr-only">Pick the word in the logo</legend>
        <div ref={row} className="relative flex flex-wrap justify-between gap-x-3">
          {FAMILY.map((id) => (
            <label key={id} data-on={id === word.now} className="group relative inline-flex min-h-11 cursor-pointer items-center">
              <input
                type="radio"
                name={group}
                value={id}
                checked={id === word.now}
                data-sfx="toggle"
                onChange={() => show(id)}
                className="peer sr-only"
              />
              <span className="font-ui text-xs font-medium uppercase tracking-[0.06em] text-[var(--b-muted)] transition-colors duration-150 group-hover:text-[var(--b-fg)] peer-checked:text-[var(--b-fg)] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-[var(--b-accent)] sm:text-[0.8125rem] sm:tracking-[0.1em]">
                {BRANDS[id].name.replace(/^GN /, "")}
              </span>
            </label>
          ))}
          <span ref={bar} aria-hidden="true" className="gn-word-bar" />
        </div>
      </fieldset>
    </div>
  );
}
