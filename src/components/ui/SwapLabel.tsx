import type { ReactNode } from "react";
import type { Outcome } from "@/lib/useConfirm";
import { cn } from "@/lib/utils";

interface SwapLabelProps {
  readonly outcome: Outcome;
  /** The label at rest. */
  readonly children: ReactNode;
  readonly done: string;
  readonly className?: string;
}

/**
 * A label that confirms in place. All its wordings share one spot sized to the longest,
 * so nothing around the button moves when it changes. Screen readers hear it through announce().
 */
export default function SwapLabel({ outcome, children, done, className }: SwapLabelProps) {
  return (
    <span className={cn("gn-swap", className)} data-outcome={outcome}>
      <span data-for="idle">{children}</span>
      <span data-for="done" aria-hidden="true">
        <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="m2 6.4 2.7 2.7L10 3.4" pathLength={1} />
        </svg>
        {done}
      </span>
      <span data-for="failed" aria-hidden="true">Failed</span>
    </span>
  );
}
