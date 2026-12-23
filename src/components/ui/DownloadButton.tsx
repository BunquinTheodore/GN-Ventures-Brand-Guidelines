"use client";

import type { ReactNode } from "react";
import { useConfirm } from "@/lib/useConfirm";
import Button from "./Button";
import type { ButtonVariant } from "./Button";
import SwapLabel from "./SwapLabel";

interface DownloadButtonProps {
  readonly href: string;
  /** What the file is, for screen readers: "GN Media badge, SVG, 4 KB". */
  readonly name: string;
  /** Save under this name instead of the file's own. */
  readonly fileName?: string;
  readonly variant?: ButtonVariant;
  readonly className?: string;
  readonly children: ReactNode;
}

/** Download link that says so when the download starts, on the button itself. */
export default function DownloadButton({ href, name, fileName, variant, className, children }: DownloadButtonProps) {
  const { outcome, confirm } = useConfirm();
  return (
    <Button
      variant={variant}
      href={href}
      download={fileName ?? true}
      aria-label={`Download ${name}`}
      onClick={() => confirm("done", `Download started: ${name}`)}
      className={className}
    >
      <SwapLabel outcome={outcome} done="Started">{children}</SwapLabel>
    </Button>
  );
}
