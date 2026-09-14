import type { StudioLessonSummary } from "@/lib/server-studio-lessons";
import type { BillingTierKey } from "@/schemas/billing.schema";

export type StudioLessonFormat = "article" | "video" | "masterclass" | "template";

export type StudioFilters = {
  format: "all" | StudioLessonFormat;
  level: "all" | "beginner" | "intermediate" | "advanced";
  platform: "all" | string;
  topic: "all" | "foundation" | "strategy" | "craft" | "planning" | "community";
};

export const defaultStudioFilters: StudioFilters = {
  format: "all",
  level: "all",
  platform: "all",
  topic: "all",
};

export interface StudioLessonCardModel {
  durationLabel: string;
  format: StudioLessonFormat;
  formatLabel: string;
  id: string;
  image: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  /** Body withheld on the user's plan; the card still shows and opens. */
  locked: boolean;
  minimumTier: BillingTierKey;
  matched: boolean;
  platformLabel: string;
  summary: string;
  title: string;
  topicLabel: string;
}

const STUDIO_THUMBS = [
  "/brand/auth/creator-phone.jpg",
  "/brand/auth/creator-camera.jpg",
  "/brand/auth/creator-skate.jpg",
] as const;

export function studioLessonFormat(lesson: StudioLessonSummary): StudioLessonFormat {
  if (lesson.attachmentsCount > 0) {
    return "template";
  }

  const summary = lesson.summary?.toLowerCase() ?? "";

  if (summary.includes("masterclass")) {
    return "masterclass";
  }

  if (summary.includes("video") || summary.includes("min")) {
    return "video";
  }

  return "article";
}

export function studioFormatLabel(format: StudioLessonFormat): string {
  switch (format) {
    case "article":
      return "Aa Article";
    case "video":
      return "▶ Video";
    case "masterclass":
      return "▶ Masterclass";
    case "template":
      return "↓ Template";
  }
}

export function studioDurationLabel(
  format: StudioLessonFormat,
  summary: string | null,
): string {
  if (format === "template") {
    return "PDF template";
  }

  if (summary?.match(/\d+\s*min/i)) {
    return summary.match(/\d+\s*min[^.]*/i)?.[0] ?? "Lesson";
  }

  if (format === "article") {
    return "6 min read";
  }

  return format === "masterclass" ? "30 min" : "10 min";
}

function hashString(value: string): number {
  let hash = 0;

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash + value.charCodeAt(index) * (index + 1)) % 9973;
  }

  return hash;
}

export function studioLessonThumb(lessonId: string): string {
  return STUDIO_THUMBS[hashString(lessonId) % STUDIO_THUMBS.length];
}

export function toStudioLessonCard(
  lesson: StudioLessonSummary,
  options: {
    matched?: boolean;
    platformLabel?: string;
  } = {},
): StudioLessonCardModel {
  const format = studioLessonFormat(lesson);
  const summary =
    lesson.summary?.trim() ||
    "Open this lesson to view the full guidance.";

  return {
    durationLabel: studioDurationLabel(format, lesson.summary),
    format,
    formatLabel: studioFormatLabel(format),
    id: lesson.id,
    image: studioLessonThumb(lesson.id),
    level: "Beginner",
    locked: lesson.locked,
    minimumTier: lesson.minimumTier,
    matched: options.matched ?? false,
    platformLabel: options.platformLabel ?? "Instagram",
    summary,
    title: lesson.title,
    topicLabel: "Foundation",
  };
}

export function filterStudioLessons(
  cards: StudioLessonCardModel[],
  filters: StudioFilters,
): StudioLessonCardModel[] {
  return cards.filter((card) => {
    if (filters.format !== "all" && card.format !== filters.format) {
      return false;
    }

    if (
      filters.level !== "all" &&
      card.level.toLowerCase() !== filters.level
    ) {
      return false;
    }

    if (
      filters.platform !== "all" &&
      card.platformLabel.toLowerCase() !== filters.platform.toLowerCase()
    ) {
      return false;
    }

    if (
      filters.topic !== "all" &&
      card.topicLabel.toLowerCase() !== filters.topic
    ) {
      return false;
    }

    return true;
  });
}

export function studioFiltersActive(filters: StudioFilters): boolean {
  return Object.values(filters).some((value) => value !== "all");
}
