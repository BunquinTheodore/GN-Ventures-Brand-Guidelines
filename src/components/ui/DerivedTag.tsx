import type { AssetSource } from "@/content/asset-types";
import Badge from "./Badge";

interface DerivedTagProps {
  /**
   * "derived" (default) for traced or generated files, "master" for files drawn from
   * the shared GN logo, "original" for owner-supplied files.
   */
  readonly kind?: AssetSource;
  readonly note?: string;
  readonly className?: string;
}

const TAGS: Readonly<Record<AssetSource, { readonly label: string; readonly title: string; readonly tone: "accent" | "amber" }>> = {
  original: { label: "Original", title: "Original file", tone: "accent" },
  master: { label: "GN master", title: "Drawn from the shared GN master logo", tone: "accent" },
  derived: { label: "Derived", title: "Derived file, not an official original", tone: "amber" },
};

/** Marks where an asset comes from: the owner, the shared GN master, or derived (never official). */
export default function DerivedTag({ kind = "derived", note, className }: DerivedTagProps) {
  const tag = TAGS[kind];
  return (
    <Badge tone={tag.tone} className={className} title={note ?? tag.title}>
      {tag.label}
    </Badge>
  );
}
