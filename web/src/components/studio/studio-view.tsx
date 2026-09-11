"use client";

import * as React from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Lightbulb,
  Lock,
  Play,
  Search,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { StudioLessonSummary } from "@/lib/server-studio-lessons";
import {
  defaultStudioFilters,
  filterStudioLessons,
  studioFiltersActive,
  studioFormatLabel,
  toStudioLessonCard,
  type StudioFilters,
  type StudioLessonCardModel,
} from "@/lib/studio";
import { cn } from "@/lib/utils";

interface StudioViewProps {
  currentDay: number;
  /** Lesson to open on arrival — the daily task card's Studio link. */
  initialLessonId?: string | null;
  lessons: StudioLessonSummary[];
  platformLabel: string;
  programmeTitle: string | null;
  progressPercent: number;
  recommendedLessonIds: string[];
  totalDays: number;
}

export function StudioView({
  currentDay,
  initialLessonId = null,
  lessons,
  platformLabel,
  programmeTitle,
  progressPercent,
  recommendedLessonIds,
  totalDays,
}: StudioViewProps) {
  const [view, setView] = React.useState<"home" | "browse">("home");
  const [filters, setFilters] = React.useState<StudioFilters>(
    defaultStudioFilters,
  );
  const [query, setQuery] = React.useState("");
  const [selectedLesson, setSelectedLesson] =
    React.useState<StudioLessonCardModel | null>(null);
  const [nudgeDismissed, setNudgeDismissed] = React.useState(false);

  React.useEffect(() => {
    setNudgeDismissed(
      window.localStorage.getItem("studio-inline-nudge-dismissed-v1") === "1",
    );
  }, []);

  const cards = React.useMemo(
    () =>
      lessons.map((lesson) =>
        toStudioLessonCard(lesson, {
          matched: recommendedLessonIds.includes(lesson.id),
          platformLabel,
        }),
      ),
    [lessons, platformLabel, recommendedLessonIds],
  );

  const recommended = React.useMemo(() => {
    const picked = recommendedLessonIds
      .map((id) => cards.find((card) => card.id === id))
      .filter((card): card is StudioLessonCardModel => Boolean(card));

    return picked.length > 0 ? picked : cards.slice(0, 3);
  }, [cards, recommendedLessonIds]);

  // The daily task card deep-links here with ?lesson=<id>; back returns to
  // the dashboard, so the link only decides what opens on arrival.
  React.useEffect(() => {
    if (!initialLessonId) {
      return;
    }

    const card = cards.find((candidate) => candidate.id === initialLessonId);

    if (card) {
      setSelectedLesson(card);
    }
  }, [cards, initialLessonId]);

  const filteredCards = React.useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const filtered = filterStudioLessons(cards, filters);

    if (!normalized) {
      return filtered;
    }

    return filtered.filter((card) => {
      const haystack =
        `${card.title} ${card.summary} ${card.formatLabel}`.toLowerCase();
      return haystack.includes(normalized);
    });
  }, [cards, filters, query]);

  function dismissNudge() {
    setNudgeDismissed(true);
    window.localStorage.setItem("studio-inline-nudge-dismissed-v1", "1");
  }

  return (
    <div className="mx-auto w-full max-w-[1180px] pb-24">
      {view === "home" ? (
        <>
          <header className="mb-[38px] flex flex-wrap items-end justify-between gap-7">
            <div>
              <p className="mb-2.5 text-xs font-extrabold uppercase tracking-[0.1em] text-accent">
                Creator learning library
              </p>
              <h1 className="text-[44px] leading-[1.02] tracking-[-0.04em] text-foreground">
                Studio
              </h1>
              <p className="mt-3 max-w-[660px] text-base leading-[1.65] text-muted">
                Learn what you need for the work in front of you, then return to
                the full library whenever you want to go deeper.
              </p>
            </div>
            <StudioPrimaryButton onClick={() => setView("browse")} type="button">
              Browse all lessons
            </StudioPrimaryButton>
          </header>

          {programmeTitle ? (
            <section
              aria-label="Current programme context"
              className="relative mb-[42px] grid items-center gap-8 overflow-hidden rounded-[30px] bg-[linear-gradient(135deg,#fff0e9_0%,#fff8f4_58%,#fff_100%)] p-8 min-[900px]:grid-cols-[1.4fr_0.6fr] dark:bg-[linear-gradient(135deg,#3d1b0f,#271713_68%,#202020)]"
            >
              <div
                aria-hidden
                className="pointer-events-none absolute -right-21 -top-28 size-[300px] rounded-full bg-accent/10"
              />
              <div className="relative z-1">
                <p className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.08em] text-[#ad1d07] dark:text-[#ffad86]">
                  <span className="size-2 rounded-full bg-accent" />
                  Matched to your programme
                </p>
                <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-[#8d2d0e] shadow-[0_5px_16px_rgba(124,48,15,0.08)] dark:bg-white/10 dark:text-[#ffbf9e]">
                  <Check aria-hidden className="size-3.5 text-accent" />
                  {platformLabel} lesson variant selected
                </span>
                <h2 className="max-w-[620px] text-[28px] leading-[1.18] tracking-[-0.025em] text-[#111] dark:text-white">
                  {currentDay > 0
                    ? `Lessons for Day ${currentDay} of ${programmeTitle}`
                    : `Lessons for ${programmeTitle}`}
                </h2>
                <p className="mt-2.5 max-w-[650px] leading-relaxed text-[#6f5146] dark:text-[#c4a79c]">
                  These lessons match your active programme and {platformLabel}{" "}
                  focus. Open one when you need guidance for today&apos;s work.
                </p>
              </div>
              <aside className="relative z-1 w-full max-w-[270px] justify-self-end rounded-[22px] bg-white/78 p-5 shadow-[0_12px_34px_rgba(124,48,15,0.08)] backdrop-blur-md dark:bg-white/7">
                <div className="flex items-center justify-between gap-3 text-[13px] text-[#8f6657] dark:text-[#c4a79c]">
                  <span>Programme progress</span>
                  <strong className="text-[#111] dark:text-white">
                    {currentDay > 0
                      ? `Day ${currentDay} of ${totalDays}`
                      : `Day 1 of ${totalDays}`}
                  </strong>
                </div>
                <div
                  aria-label={`${progressPercent} percent complete`}
                  className="my-3.5 h-1.5 overflow-hidden rounded-full bg-[#f3d7ca] dark:bg-[#5c3427]"
                >
                  <span
                    className="block h-full rounded-full bg-accent"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <Link
                  className="text-[13px] font-bold text-foreground underline underline-offset-4"
                  href="/programs?tab=tasks"
                >
                  View today&apos;s tasks
                </Link>
              </aside>
            </section>
          ) : null}

          <section aria-labelledby="studio-for-you-title" className="mt-10">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-5">
              <div>
                <h2
                  className="text-[28px] leading-[1.15] tracking-[-0.025em] text-foreground"
                  id="studio-for-you-title"
                >
                  For you
                </h2>
                <p className="mt-1.5 text-sm leading-normal text-muted">
                  Selected for your current task and experience level.
                </p>
              </div>
              <button
                className="text-sm font-bold text-foreground underline underline-offset-4"
                onClick={() => setView("browse")}
                type="button"
              >
                See the full library →
              </button>
            </div>

            {recommended.length > 0 ? (
              <div className="grid gap-[22px] min-[900px]:grid-cols-3">
                {recommended.map((lesson) => (
                  <StudioLessonCard
                    key={lesson.id}
                    lesson={lesson}
                    onOpen={setSelectedLesson}
                  />
                ))}
              </div>
            ) : (
              <StudioEmptyPanel message="Lessons will appear here once programme content is published." />
            )}
          </section>

          {!nudgeDismissed && recommended[0] ? (
            <aside
              aria-label="Related lesson suggestion"
              className="mt-[30px] flex flex-col gap-4 rounded-3xl bg-surface p-5 min-[760px]:flex-row min-[760px]:items-center"
            >
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#fff0e9] text-accent dark:bg-[#4a2114]">
                <Lightbulb aria-hidden className="size-6" />
              </div>
              <div className="min-w-0 flex-1">
                <strong className="block text-[15px] text-foreground">
                  Go deeper after today&apos;s task
                </strong>
                <span className="mt-1 block text-[13px] leading-snug text-muted">
                  Finished today&apos;s work? Open{" "}
                  <span className="font-semibold text-foreground">
                    {recommended[0].title}
                  </span>{" "}
                  to sharpen it without losing your voice.
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <StudioPrimaryButton
                  onClick={() => setSelectedLesson(recommended[0])}
                  type="button"
                >
                  Open lesson
                </StudioPrimaryButton>
                <StudioSecondaryButton onClick={dismissNudge} type="button">
                  Dismiss
                </StudioSecondaryButton>
              </div>
            </aside>
          ) : null}
        </>
      ) : (
        <>
          <button
            className="mb-7 inline-flex items-center gap-2 text-[13px] font-bold text-muted transition-colors hover:text-foreground"
            onClick={() => setView("home")}
            type="button"
          >
            <ArrowLeft aria-hidden className="size-4" />
            Studio home
          </button>

          <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.1em] text-accent">
                Full library
              </p>
              <h1 className="text-[36px] leading-[1.05] tracking-[-0.035em] text-foreground">
                Browse lessons
              </h1>
              <p className="mt-2 text-muted">
                Explore every lesson published for your programme.
              </p>
            </div>
            <p className="text-[13px] font-bold text-muted">
              {filteredCards.length}{" "}
              {filteredCards.length === 1 ? "lesson" : "lessons"}
            </p>
          </div>

          <div
            aria-label="Filter Studio lessons"
            className="mb-7 grid gap-3 rounded-[22px] bg-surface p-[18px] min-[980px]:grid-cols-[repeat(4,minmax(0,1fr))_auto]"
          >
            <StudioFilterField
              id="studio-format-filter"
              label="Format"
              onChange={(value) =>
                setFilters((current) => ({
                  ...current,
                  format: value as StudioFilters["format"],
                }))
              }
              options={[
                { label: "All formats", value: "all" },
                { label: "Article", value: "article" },
                { label: "Video", value: "video" },
                { label: "Masterclass", value: "masterclass" },
                { label: "Template", value: "template" },
              ]}
              value={filters.format}
            />
            <StudioFilterField
              id="studio-level-filter"
              label="Skill level"
              onChange={(value) =>
                setFilters((current) => ({
                  ...current,
                  level: value as StudioFilters["level"],
                }))
              }
              options={[
                { label: "All levels", value: "all" },
                { label: "Beginner", value: "beginner" },
              ]}
              value={filters.level}
            />
            <StudioFilterField
              id="studio-platform-filter"
              label="Platform"
              onChange={(value) =>
                setFilters((current) => ({
                  ...current,
                  platform: value,
                }))
              }
              options={[
                { label: "All platforms", value: "all" },
                { label: platformLabel, value: platformLabel },
              ]}
              value={filters.platform}
            />
            <StudioFilterField
              id="studio-topic-filter"
              label="Topic"
              onChange={(value) =>
                setFilters((current) => ({
                  ...current,
                  topic: value as StudioFilters["topic"],
                }))
              }
              options={[
                { label: "All topics", value: "all" },
                { label: "Foundation", value: "foundation" },
              ]}
              value={filters.topic}
            />
            <button
              className={cn(
                "inline-flex h-11 items-center justify-center gap-1.5 self-end rounded-xl px-3.5 text-xs font-bold text-muted transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                studioFiltersActive(filters) &&
                  "text-accent hover:bg-background hover:text-foreground",
              )}
              disabled={!studioFiltersActive(filters)}
              onClick={() => setFilters(defaultStudioFilters)}
              type="button"
            >
              <X aria-hidden className="size-3.5" />
              Clear filters
            </button>
          </div>

          <div className="relative mb-5 max-w-xl">
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            />
            <input
              aria-label="Search lessons"
              className="h-11 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm text-foreground outline-none transition-[border-color,box-shadow] focus:border-accent focus:ring-[3px] focus:ring-accent/15"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search lessons"
              value={query}
            />
          </div>

          {filteredCards.length > 0 ? (
            <div className="grid gap-[22px] min-[900px]:grid-cols-3">
              {filteredCards.map((lesson) => (
                <StudioLessonCard
                  key={lesson.id}
                  lesson={lesson}
                  onOpen={setSelectedLesson}
                />
              ))}
            </div>
          ) : (
            <StudioBrowseEmpty onReset={() => {
              setFilters(defaultStudioFilters);
              setQuery("");
            }} />
          )}
        </>
      )}

      <LessonDialog
        lesson={selectedLesson}
        onClose={() => setSelectedLesson(null)}
      />
    </div>
  );
}

function StudioPrimaryButton({
  children,
  className,
  onClick,
  type = "button",
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  type?: "button";
}) {
  return (
    <button
      className={cn(
        "inline-flex min-h-[42px] items-center justify-center rounded-full bg-accent px-5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(249,86,22,0.18)] transition-[transform,background] hover:-translate-y-px hover:bg-[#e9470b]",
        className,
      )}
      onClick={onClick}
      type={type}
    >
      {children}
    </button>
  );
}

function StudioSecondaryButton({
  children,
  onClick,
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button";
}) {
  return (
    <button
      className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-border bg-background px-5 text-sm font-bold text-foreground transition-colors hover:border-foreground"
      onClick={onClick}
      type={type}
    >
      {children}
    </button>
  );
}

function StudioFilterField({
  id,
  label,
  onChange,
  options,
  value,
}: {
  id: string;
  label: string;
  onChange: (value: string) => void;
  options: Array<{ label: string; value: string }>;
  value: string;
}) {
  const hasValue = value !== "all";

  return (
    <div className="min-w-0">
      <label
        className="mb-1.5 block ps-0.5 text-[10px] font-extrabold uppercase tracking-[0.07em] text-muted"
        htmlFor={id}
      >
        {label}
      </label>
      <div
        className={cn(
          "relative h-11 rounded-xl border border-border bg-background transition-[border-color,box-shadow,background]",
          hasValue && "border-accent/60 bg-accent/5",
        )}
      >
        <select
          className="size-full cursor-pointer appearance-none bg-transparent px-3.5 pe-10 text-[13px] font-bold text-foreground outline-none"
          id={id}
          onChange={(event) => onChange(event.target.value)}
          value={value}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted"
        />
      </div>
    </div>
  );
}

function StudioLessonCard({
  lesson,
  onOpen,
}: {
  lesson: StudioLessonCardModel;
  onOpen: (lesson: StudioLessonCardModel) => void;
}) {
  return (
    <button
      aria-label={`Open ${lesson.title}`}
      className="group flex w-full flex-col overflow-hidden rounded-[26px] bg-background text-left shadow-[0_0_0_1px_var(--border),0_12px_36px_rgba(20,20,20,0.045)] transition-[transform,box-shadow] hover:-translate-y-1 hover:shadow-[0_0_0_1px_rgba(249,86,22,0.5),0_18px_42px_rgba(20,20,20,0.09)]"
      onClick={() => onOpen(lesson)}
      type="button"
    >
      <div className="relative aspect-video w-full overflow-hidden">
        <Image
          alt=""
          className="object-cover"
          fill
          sizes="(min-width: 900px) 33vw, 100vw"
          src={lesson.image}
        />
        <div className="absolute inset-0 bg-linear-to-b from-black/20 via-transparent to-black/10" />
        <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full bg-[rgba(18,18,18,0.78)] px-2.5 py-1.5 text-[11px] font-extrabold text-white backdrop-blur-sm">
          {lesson.formatLabel}
        </span>
        {lesson.locked ? (
          <span className="absolute right-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1.5 text-xs font-extrabold text-accent-foreground">
            <Lock aria-hidden className="size-3" />
            Creator
          </span>
        ) : null}
      </div>
      <span className="flex flex-1 flex-col p-5">
        <h3 className="mb-2 text-[19px] leading-tight tracking-[-0.015em] text-foreground">
          {lesson.title}
        </h3>
        <p className="text-[13px] leading-snug text-muted">{lesson.summary}</p>
        <span className="mt-[18px] flex flex-wrap gap-1.5">
          <span className="rounded-full bg-[#fff0e9] px-2.5 py-1.5 text-[11px] font-bold text-[#ad1d07] dark:bg-[#4a2114] dark:text-[#ffad86]">
            {lesson.platformLabel}
          </span>
          {lesson.matched ? (
            <span className="rounded-full bg-[#e8f7ef] px-2.5 py-1.5 text-[11px] font-bold text-[#216a49] dark:bg-[#173a29] dark:text-[#89ddb3]">
              Matched variant
            </span>
          ) : null}
          <span className="rounded-full bg-surface px-2.5 py-1.5 text-[11px] font-bold text-muted">
            {lesson.level}
          </span>
        </span>
        <span className="mt-auto flex justify-between gap-3 pt-[18px] text-[11px] font-semibold text-muted">
          <span>{lesson.durationLabel}</span>
          <span>{lesson.topicLabel}</span>
        </span>
      </span>
    </button>
  );
}

function StudioEmptyPanel({ message }: { message: string }) {
  return (
    <div className="rounded-[26px] border border-dashed border-border px-6 py-12 text-center">
      <p className="text-sm text-muted">{message}</p>
    </div>
  );
}

function StudioBrowseEmpty({ onReset }: { onReset: () => void }) {
  return (
    <div className="mx-auto max-w-[560px] px-6 py-12 text-center">
      <div className="mx-auto mb-4 grid size-16 place-items-center rounded-[22px] bg-[#fff0e9] text-accent dark:bg-[#4a2114]">
        <Search aria-hidden className="size-7" />
      </div>
      <h3 className="mb-2 text-[22px] font-bold text-foreground">
        No lessons match those filters
      </h3>
      <p className="mb-5 leading-relaxed text-muted">
        Try broadening your selection or reset the filters to see the complete
        Studio library.
      </p>
      <StudioPrimaryButton onClick={onReset} type="button">
        Reset filters
      </StudioPrimaryButton>
    </div>
  );
}

/**
 * The paid-gate panel. The api has already withheld the body, the video
 * reference and the downloads for this plan; this is only the explanation
 * and the way to the Account section, which owns the upgrade.
 */
function LessonGate({ lesson }: { lesson: StudioLessonCardModel }) {
  return (
    <div className="grid items-center gap-7 rounded-3xl bg-surface p-7 min-[760px]:grid-cols-[0.75fr_1.25fr]">
      <div className="relative flex min-h-55 items-center justify-center overflow-hidden rounded-xl bg-foreground-soft text-background">
        <Image alt="" className="object-cover opacity-40 blur-[6px]" fill src={lesson.image} />
        <span className="relative z-1 grid size-16 place-items-center rounded-full bg-background/15 backdrop-blur-sm">
          <Lock aria-hidden className="size-7" />
        </span>
      </div>
      <div>
        <p className="text-xs font-extrabold uppercase text-accent">
          Creator lesson
        </p>
        <h3 className="mt-2 text-2xl text-foreground">Unlock the full lesson</h3>
        <p className="mt-2.5 leading-relaxed text-muted">
          You can see this lesson because the whole Studio library is open to
          browse. Premium masterclasses and templates open on the Creator plan.
        </p>
        <Link
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          href="/settings/account"
        >
          View Creator plan
        </Link>
      </div>
    </div>
  );
}

function LessonDialog({
  lesson,
  onClose,
}: {
  lesson: StudioLessonCardModel | null;
  onClose: () => void;
}) {
  React.useEffect(() => {
    if (!lesson) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lesson, onClose]);

  if (!lesson) {
    return null;
  }

  const typeLabel = studioFormatLabel(lesson.format)
    .replace("▶ ", "")
    .replace("Aa ", "")
    .replace("↓ ", "");

  return (
    <div
      aria-labelledby="studio-lesson-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(12,12,12,0.7)] p-6 backdrop-blur-sm"
      role="dialog"
    >
      <button
        aria-label="Close lesson details"
        className="absolute inset-0"
        onClick={onClose}
        type="button"
      />
      <div className="relative z-1 max-h-[90vh] w-full max-w-[900px] overflow-auto rounded-[30px] bg-background shadow-[0_30px_100px_rgba(0,0,0,0.34)]">
        <div className="flex items-start justify-between gap-5 border-b border-border px-8 pb-5 pt-8">
          <div className="min-w-0">
            <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-accent">
              {typeLabel} lesson
            </p>
            <h2
              className="mt-2 text-[32px] leading-[1.12] tracking-[-0.03em] text-foreground"
              id="studio-lesson-title"
            >
              {lesson.title}
            </h2>
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              <span className="rounded-full bg-surface px-2.5 py-1.5 text-[11px] font-bold text-[#ad1d07] dark:text-[#ffad86]">
                {lesson.platformLabel}
              </span>
              {lesson.matched ? (
                <span className="rounded-full bg-[#e8f7ef] px-2.5 py-1.5 text-[11px] font-bold text-[#216a49] dark:bg-[#173a29] dark:text-[#89ddb3]">
                  Matched variant
                </span>
              ) : null}
              <span className="rounded-full bg-surface px-2.5 py-1.5 text-[11px] font-bold text-muted">
                {lesson.level}
              </span>
              <span className="rounded-full bg-surface px-2.5 py-1.5 text-[11px] font-bold text-muted">
                {lesson.topicLabel}
              </span>
              <span className="rounded-full bg-surface px-2.5 py-1.5 text-[11px] font-bold text-muted">
                {lesson.durationLabel}
              </span>
            </div>
          </div>
          <button
            aria-label="Close"
            className="grid size-[38px] shrink-0 place-items-center rounded-full bg-surface text-xl text-foreground transition-colors hover:bg-border"
            onClick={onClose}
            type="button"
          >
            ×
          </button>
        </div>

        <div className="px-8 py-7">
          {lesson.locked ? (
            <LessonGate lesson={lesson} />
          ) : lesson.format === "template" ? (
            <div className="grid items-center gap-7 rounded-3xl bg-surface p-7 min-[760px]:grid-cols-[0.75fr_1.25fr]">
              <div
                aria-label="PDF template preview"
                className="aspect-4/5 rounded-[10px] bg-white p-6 text-[#111] shadow-[0_18px_44px_rgba(0,0,0,0.13)]"
              >
                <div className="mb-3 h-3.5 w-[58%] rounded-full bg-[#111]" />
                <div className="mb-2.5 h-2 rounded-full bg-[#eee]" />
                <div className="mb-2.5 h-2 rounded-full bg-[#eee]" />
                <div className="mb-2.5 h-2 w-[72%] rounded-full bg-[#eee]" />
                <div className="mb-2.5 h-2 rounded-full bg-[#eee]" />
                <div className="mb-2.5 h-2 w-[64%] rounded-full bg-[#eee]" />
              </div>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-accent">
                  PDF template
                </p>
                <h3 className="mt-2 text-2xl text-foreground">
                  Ready to use in your next planning session
                </h3>
                <p className="mt-2.5 leading-relaxed text-muted">
                  {lesson.summary}
                </p>
                <StudioPrimaryButton className="mt-5" type="button">
                  Download PDF
                </StudioPrimaryButton>
              </div>
            </div>
          ) : lesson.format === "article" ? (
            <article className="mx-auto max-w-[680px] text-base leading-[1.75] text-foreground">
              <p className="mb-6 text-lg text-muted">{lesson.summary}</p>
              <p>
                Full lesson content is authored in CMS. Return to your daily
                task when you are ready to apply this guidance.
              </p>
            </article>
          ) : (
            <>
              <div className="relative mb-6 flex min-h-[340px] items-center justify-center overflow-hidden rounded-[22px] bg-[#111] text-white">
                <Image
                  alt=""
                  className="object-cover opacity-70"
                  fill
                  src={lesson.image}
                />
                <div className="absolute inset-0 bg-linear-to-b from-black/40 to-black/55" />
                <button
                  aria-label={`Play ${lesson.title}`}
                  className="relative z-1 flex size-16 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm"
                  type="button"
                >
                  <Play aria-hidden className="ms-0.5 size-7 fill-current" />
                </button>
              </div>
              <article className="mx-auto max-w-[680px] text-base leading-[1.75] text-foreground">
                <p className="mb-6 text-lg text-muted">
                  This lesson opens here without taking you out of your
                  programme.
                </p>
                <p>{lesson.summary}</p>
              </article>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
