import { GnMark } from "@/components/gn/gn-mark";
import { cn } from "@/lib/utils";

interface WordmarkProps {
  /** The mark alone, sized for the collapsed rail. */
  readonly compact?: boolean;
  readonly className?: string;
}

/** The GN Ventures logo, with the name as live text next to it where there is room. */
export default function Wordmark({ compact = false, className }: WordmarkProps) {
  return (
    <a
      href="#main"
      data-sfx="nav"
      aria-label="GN Ventures Brand Guidelines, back to top"
      className={cn("gn-nav-link inline-flex min-h-11 shrink-0 items-center gap-3 text-[var(--fog)]", className)}
    >
      <GnMark alt="" className={compact ? "h-7 max-w-none" : "h-10 max-w-none lg:h-9"} priority />
      {compact ? null : <span className="text-sm font-semibold tracking-[0.12em] max-sm:hidden">GN Ventures</span>}
    </a>
  );
}
