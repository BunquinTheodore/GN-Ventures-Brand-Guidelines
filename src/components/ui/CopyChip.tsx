"use client";

import { useCopy } from "@/lib/useConfirm";
import { cn } from "@/lib/utils";
import SwapLabel from "./SwapLabel";

interface CopyChipProps {
  /** Text shown and copied. */
  readonly value: string;
  /** Optional accessible name, defaults to "Copy <value>". */
  readonly label?: string;
  /** Copy this instead of the displayed value. */
  readonly copyValue?: string;
  readonly className?: string;
}

/** Small mono chip that copies its value on click or Enter/Space. The value lights up like selected text. */
export default function CopyChip({ value, label, copyValue, className }: CopyChipProps) {
  const { outcome, copy } = useCopy();
  return (
    <button
      type="button"
      data-sfx="none"
      aria-label={label ?? `Copy ${value}`}
      onClick={() => copy(copyValue ?? value)}
      className={cn(
        // The chip stays 32px tall; the area that takes a finger is 44px.
        "relative inline-flex min-h-8 items-center gap-2 rounded-md border border-[var(--b-border)] bg-[color-mix(in_srgb,var(--b-fg)_7%,transparent)] px-2.5 py-1 font-mono text-xs text-[var(--b-fg)] transition-colors after:absolute after:inset-x-0 after:-inset-y-1.5 hover:border-[var(--b-accent)] hover:bg-[color-mix(in_srgb,var(--b-accent)_14%,transparent)] active:bg-[color-mix(in_srgb,var(--b-accent)_24%,transparent)]",
        className,
      )}
    >
      <span className="gn-picked" data-on={outcome === "done"}>{value}</span>
      <SwapLabel outcome={outcome} done="Copied" className="text-[var(--b-tone-1,var(--b-accent))]">Copy</SwapLabel>
    </button>
  );
}
