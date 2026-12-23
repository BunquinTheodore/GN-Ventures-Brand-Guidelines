"use client";

import Deferred from "@/components/ui/Deferred";
import { findSection, NAV_PARTS } from "@/content/nav";

/**
 * Below-the-fold sections, in page order. Heights are MEASURED from the production build
 * (every section mounted, Downloads showing its first page of 24 cards, lazy images loaded, headless Chrome) at viewport widths
 * 375, 640, 768, 1024, 1280 and 1536 px. Re-measure after any content change with `node scripts/measure-heights.mjs --check`; a stale
 * value only costs a small layout shift when the real section mounts, never a wrong anchor.
 */
const SECTIONS = [
  { id: "logo", heights: [2924, 2659, 2479, 2832, 2398, 2049], load: () => import("@/components/sections/logo/Logo") },
  { id: "clear-space", heights: [2389, 2403, 2472, 1932, 1651, 1406], load: () => import("@/components/sections/logo/ClearSpace") },
  { id: "lockups", heights: [3466, 2090, 2243, 2325, 1667, 1671], load: () => import("@/components/sections/logo/Lockups") },
  { id: "mark", heights: [3855, 2809, 2654, 1638, 1537, 1585], load: () => import("@/components/sections/logo/Mark") },
  { id: "placement", heights: [4008, 2821, 2806, 2615, 2041, 2159], load: () => import("@/components/sections/logo/Placement") },
  { id: "misuse", heights: [3150, 1832, 1838, 1821, 1286, 1342], load: () => import("@/components/sections/logo/Misuse") },
  { id: "color-core", heights: [6312, 4307, 4288, 3550, 2875, 2656], load: () => import("@/components/sections/foundations/ColorCore") },
  { id: "color-ink", heights: [4931, 3999, 3893, 3365, 2979, 2803], load: () => import("@/components/sections/foundations/ColorInk") },
  { id: "typography", heights: [4213, 3372, 2616, 2919, 2236, 1995], load: () => import("@/components/sections/foundations/Typography") },
  { id: "type-scale", heights: [3307, 2750, 2842, 2587, 2240, 2044], load: () => import("@/components/sections/foundations/TypeScale") },
  { id: "numbers", heights: [3155, 1992, 2084, 1817, 1351, 1216], load: () => import("@/components/sections/foundations/Numbers") },
  { id: "spacing", heights: [2817, 2523, 2477, 2164, 1960, 1896], load: () => import("@/components/sections/foundations/Spacing") },
  { id: "motion", heights: [3012, 2596, 2537, 2059, 1766, 1680], load: () => import("@/components/sections/foundations/Motion") },
  { id: "voice", heights: [4824, 3918, 3090, 3271, 2511, 2313], load: () => import("@/components/sections/system/Voice") },
  { id: "imagery", heights: [3757, 3637, 4016, 1761, 1620, 1685], load: () => import("@/components/sections/system/Imagery") },
  { id: "components", heights: [3133, 2248, 2224, 2245, 1866, 1509], load: () => import("@/components/sections/system/Components") },
  { id: "presentations", heights: [2664, 2570, 1920, 1994, 1416, 1269], load: () => import("@/components/sections/system/Presentations") },
  { id: "applications", heights: [5456, 6414, 3612, 2725, 2269, 2311], load: () => import("@/components/sections/system/Applications") },
  { id: "compliance", heights: [3344, 2448, 2301, 2584, 2032, 1685], load: () => import("@/components/sections/system/Compliance") },
  { id: "family", heights: [5074, 3435, 3378, 3405, 2647, 2481], load: () => import("@/components/sections/Family") },
  { id: "departments", heights: [2945, 2333, 2364, 2305, 2194, 2195], load: () => import("@/components/sections/departments/DepartmentSheet") },
  { id: "fonts", heights: [10690, 9008, 8883, 9079, 5372, 5031], load: () => import("@/components/sections/Fonts") },
  { id: "downloads", heights: [13534, 7986, 7349, 6728, 5642, 4738], load: () => import("@/components/sections/Downloads") },
] as const;

const PART_TITLE_BY_SECTION: ReadonlyMap<string, string> = new Map(
  NAV_PARTS.flatMap((part) => part.sections.map((section) => [section.id, part.title] as const)),
);

/** Every section after the first two. Server renders only headings at the right height for these. */
export default function DeferredSections() {
  return (
    <>
      {SECTIONS.map((s) => {
        const nav = findSection(s.id);
        return (
          <Deferred
            key={s.id}
            id={s.id}
            num={nav?.num}
            eyebrow={PART_TITLE_BY_SECTION.get(s.id) ?? "Brand guidelines"}
            title={nav?.title ?? s.id}
            heights={s.heights}
            load={s.load}
          />
        );
      })}
    </>
  );
}
