"use client";

import type { Swatch } from "@/content/types";
import { useCopy } from "@/lib/useConfirm";
import { cn } from "@/lib/utils";
import SwapLabel from "./SwapLabel";

interface SwatchCardProps {
  readonly swatch: Swatch;
  readonly className?: string;
}

const PAINTABLE = /gradient|rgba?\(|oklch|color-mix|hsl/i;
const CHECKER =
  "conic-gradient(rgba(128,128,128,0.35) 25%, transparent 0 50%, rgba(128,128,128,0.35) 0 75%, transparent 0) 0 0 / 14px 14px";

function paintFor(swatch: Swatch): string {
  if (swatch.css && PAINTABLE.test(swatch.css)) return swatch.css;
  return swatch.hex ?? "transparent";
}

/** Color tile. Click (or Enter/Space) copies the hex, or the css value when there is no hex. */
export default function SwatchCard({ swatch, className }: SwatchCardProps) {
  const { outcome, copy } = useCopy();
  const value = swatch.hex ?? swatch.css ?? "";
  const picked = outcome === "done";

  return (
    <button
      type="button"
      data-sfx="none"
      onClick={() => copy(value, `${swatch.name} ${value}`)}
      aria-label={`Copy ${swatch.name} ${value}`}
      className={cn(
        "group flex w-full flex-col overflow-hidden rounded-[var(--b-radius)] border border-[var(--b-border)] bg-[var(--b-surface)] text-left transition-[translate,border-color] duration-200 hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--b-fg)_40%,transparent)] active:translate-y-0",
        className,
      )}
    >
      <span className="block h-24 w-full" style={{ background: CHECKER }}>
        <span className="block h-full w-full" style={{ background: paintFor(swatch) }} />
      </span>
      <span className="flex flex-1 flex-col gap-1 p-3.5">
        <span className="flex items-center justify-between gap-2">
          <span className="font-ui text-sm font-semibold text-[var(--b-fg)]">{swatch.name}</span>
          <SwapLabel outcome={outcome} done="Copied" className="font-ui text-[0.6875rem] uppercase tracking-[0.1em] text-[var(--b-accent)]">
            Copy
          </SwapLabel>
        </span>
        {swatch.hex ? (
          <span className="font-mono text-xs text-[var(--b-fg)]">
            <span className="gn-picked" data-on={picked}>{swatch.hex.toUpperCase()}</span>
          </span>
        ) : null}
        {swatch.css && swatch.css !== swatch.hex ? (
          <span className="break-all font-mono text-[0.6875rem] text-[var(--b-muted)]">
            {swatch.hex ? swatch.css : <span className="gn-picked" data-on={picked}>{swatch.css}</span>}
          </span>
        ) : null}
        <span className="text-[0.8125rem] leading-snug text-[var(--b-muted)]">{swatch.role}</span>
      </span>
    </button>
  );
}
