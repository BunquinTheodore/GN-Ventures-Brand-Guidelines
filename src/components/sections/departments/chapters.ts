import type { ComponentType } from "react";
import type { ChapterPartKey } from "../brands/parts/shared";
import type { DepartmentId } from "./selection";

export type ChapterComponent = ComponentType<{ readonly onlyPart?: ChapterPartKey }>;

const LOADERS: Readonly<Record<DepartmentId, () => Promise<{ readonly default: ChapterComponent }>>> = {
  media: () => import("../brands/MediaChapter"),
  academy: () => import("../brands/AcademyChapter"),
  club: () => import("../brands/ClubChapter"),
  labs: () => import("../brands/LabsChapter"),
  mazal: () => import("../brands/MazalChapter"),
  commune: () => import("../brands/CommuneChapter"),
};

/** A department's chapter code. Loaded on demand; asking again is free, and asking after a failure tries again. */
export function loadChapter(brand: DepartmentId): Promise<ChapterComponent> {
  return LOADERS[brand]().then((mod) => mod.default);
}
