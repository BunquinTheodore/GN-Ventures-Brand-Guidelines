import { Badge, DerivedTag, DownloadButton } from "@/components/ui";
import type { AssetSource, BrandAsset, VectorStatus } from "@/content/asset-types";
import { MISSING_ASSETS, VECTOR_STATUS, assetsFor } from "@/content/assets";
import { previewFor } from "@/content/previews";
import { PartFrame, SubHeading, brandOf, dimensions, formatBytes, type ChapterPartProps } from "./shared";

const PREVIEWABLE = new Set(["png", "jpg", "webp", "svg"]);
const THUMB_PX = 48;

const VECTOR_LABEL: Readonly<Record<VectorStatus, string>> = {
  original: "Vectors original",
  master: "One vector master",
  traced: "Vectors traced",
  placeholder: "Vectors pending",
};

/** "4 original, 22 from the GN master." Sources a brand does not have are left out. */
function sourceSummary(assets: readonly BrandAsset[]): string {
  const count = (source: AssetSource) => assets.filter((a) => a.source === source).length;
  const derived = count("derived");
  const parts = [
    [count("original"), "original"],
    [count("master"), "from the GN master"],
    [derived, "derived"],
  ] as const;
  const list = parts.filter(([n]) => n > 0).map(([n, label]) => `${n} ${label}`).join(", ");
  return derived > 0 ? `${list}. Derived files are never official.` : `${list}.`;
}

function Thumb({ asset }: { readonly asset: BrandAsset }) {
  if (!PREVIEWABLE.has(asset.format)) {
    return (
      <span className="flex h-12 w-12 items-center justify-center rounded-md border border-[var(--b-border)] font-mono text-[0.625rem] uppercase text-[var(--b-muted)]">
        {asset.format}
      </span>
    );
  }
  // 320 px WebP preview (2 to 20 KB) instead of the full download file.
  const preview = previewFor(asset.id);
  return (
    // Static brand files already sized for the web. A plain img keeps the table light.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={preview?.src ?? asset.file}
      alt=""
      width={THUMB_PX}
      height={THUMB_PX}
      loading="lazy"
      decoding="async"
      className="h-12 w-12 rounded-md border border-[var(--b-border)] bg-[color-mix(in_srgb,var(--b-fg)_8%,transparent)] object-contain"
    />
  );
}

function fileName(asset: BrandAsset): string {
  return asset.file.split("/").pop() ?? asset.file;
}

/** Downloads: every file registered for this brand, tagged by source, with provenance. */
export default function ChapterDownloads({ brand: id, className }: ChapterPartProps) {
  const brand = brandOf(id);
  const assets = assetsFor(id);
  const missing = MISSING_ASSETS.filter((m) => m.brand === id);
  const vector = VECTOR_STATUS[id];
  const trusted = vector.status === "original" || vector.status === "master";
  return (
    <PartFrame
      brand={id}
      part="downloads"
      title="Downloads"
      lead={`${assets.length} files for ${brand.name}: ${sourceSummary(assets)}`}
      className={className}
    >
      <p className="flex flex-wrap items-start gap-2 text-base leading-relaxed text-[var(--b-muted)]">
        <Badge tone={trusted ? "accent" : "amber"}>{VECTOR_LABEL[vector.status]}</Badge>
        <span>{vector.note}</span>
      </p>
      <div className="overflow-x-auto rounded-[var(--b-radius)] border border-[var(--b-border)]">
        <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
          <caption className="sr-only">{brand.name} downloadable files</caption>
          <thead>
            <tr className="border-b border-[var(--b-border)] font-ui text-xs uppercase tracking-[0.1em] text-[var(--b-muted)]">
              <th scope="col" className="p-3 font-medium">Preview</th>
              <th scope="col" className="p-3 font-medium">File</th>
              <th scope="col" className="p-3 font-medium">Format</th>
              <th scope="col" className="p-3 font-medium">Size</th>
              <th scope="col" className="p-3 font-medium">Source</th>
              <th scope="col" className="p-3 font-medium"><span className="sr-only">Download</span></th>
            </tr>
          </thead>
          <tbody>
            {assets.map((a) => (
              <tr key={a.id} className="border-b border-[var(--b-border)] align-middle last:border-0">
                <td className="p-3"><Thumb asset={a} /></td>
                <td className="p-3">
                  <span className="block text-[var(--b-fg)]">{a.label}</span>
                  <span className="block font-mono text-xs text-[var(--b-muted)]" title={a.provenance}>{fileName(a)}</span>
                </td>
                <td className="p-3 font-mono text-xs text-[var(--b-muted)]">{a.format.toUpperCase()}<br />{dimensions(a)}</td>
                <td className="p-3 font-mono text-xs text-[var(--b-muted)]">{formatBytes(a.bytes)}</td>
                <td className="p-3"><DerivedTag kind={a.source} note={a.provenance} /></td>
                <td className="p-3 text-right">
                  <DownloadButton variant="outline" href={a.file} fileName={fileName(a)} name={a.label} className="min-h-11 px-4 text-xs">
                    Download
                  </DownloadButton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {missing.length > 0 ? (
        <div>
          <SubHeading>Not collected yet</SubHeading>
          <ul className="grid gap-3 md:grid-cols-2">
            {missing.map((m) => (
              <li key={m.name} className="rounded-[var(--b-radius)] border border-[var(--b-border)] p-4 text-[0.9375rem] leading-relaxed">
                <span className="block text-[var(--b-fg)]">{m.name}</span>
                <span className="text-[var(--b-muted)]">{m.reason}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </PartFrame>
  );
}
