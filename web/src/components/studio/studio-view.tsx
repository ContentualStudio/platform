"use client";

import * as React from "react";
import { BookOpen, FileDown, Search, Video, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { StudioLessonSummary } from "@/lib/server-studio-lessons";
import { cn } from "@/lib/utils";

interface StudioViewProps {
  lessons: StudioLessonSummary[];
  programmeTitle: string | null;
  recommendedLessonIds: string[];
}

export function StudioView({
  lessons,
  programmeTitle,
  recommendedLessonIds,
}: StudioViewProps) {
  const [view, setView] = React.useState<"home" | "browse">("home");
  const [query, setQuery] = React.useState("");
  const [selectedLesson, setSelectedLesson] =
    React.useState<StudioLessonSummary | null>(null);

  const recommended = React.useMemo(() => {
    if (recommendedLessonIds.length === 0) {
      return lessons.slice(0, 3);
    }

    const picked = recommendedLessonIds
      .map((id) => lessons.find((lesson) => lesson.id === id))
      .filter((lesson): lesson is StudioLessonSummary => Boolean(lesson));

    return picked.length > 0 ? picked : lessons.slice(0, 3);
  }, [lessons, recommendedLessonIds]);

  const filteredLessons = React.useMemo(() => {
    const normalized = query.trim().toLowerCase();

    if (!normalized) {
      return lessons;
    }

    return lessons.filter((lesson) => {
      const haystack = `${lesson.title} ${lesson.summary ?? ""}`.toLowerCase();
      return haystack.includes(normalized);
    });
  }, [lessons, query]);

  return (
    <main className="w-full pb-8">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-accent">
            Creator learning library
          </p>
          <h1 className="text-4xl font-black tracking-tight text-foreground sm:text-5xl">
            Studio
          </h1>
          <p className="mt-2 max-w-150 text-sm text-muted">
            Learn what you need for the work in front of you, then return to
            the full library whenever you want to go deeper.
          </p>
        </div>
        {view === "home" ? (
          <Button
            className="rounded-full"
            onClick={() => setView("browse")}
            type="button"
            variant="outline"
          >
            Browse library
          </Button>
        ) : (
          <Button
            className="rounded-full"
            onClick={() => setView("home")}
            type="button"
            variant="outline"
          >
            Back to Studio
          </Button>
        )}
      </header>

      {view === "home" ? (
        <>
          {programmeTitle ? (
            <section className="mb-8 rounded-4xl bg-surface p-6">
              <p className="text-2xs font-extrabold uppercase tracking-widest text-muted">
                Your programme
              </p>
              <p className="mt-1 text-xl font-extrabold text-foreground">
                {programmeTitle}
              </p>
            </section>
          ) : null}

          <section className="mb-10">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-2xl font-extrabold tracking-tight text-foreground">
                For you
              </h2>
            </div>
            {recommended.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {recommended.map((lesson) => (
                  <LessonCard
                    key={lesson.id}
                    lesson={lesson}
                    matched
                    onOpen={setSelectedLesson}
                  />
                ))}
              </div>
            ) : (
              <EmptyState message="Lessons will appear here once programme content is published." />
            )}
          </section>
        </>
      ) : (
        <section>
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <div className="relative min-w-60 flex-1">
              <Search
                aria-hidden
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
              />
              <Input
                aria-label="Search lessons"
                className="pl-9"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search lessons"
                value={query}
              />
            </div>
            <p className="text-sm font-semibold text-muted">
              {filteredLessons.length} result
              {filteredLessons.length === 1 ? "" : "s"}
            </p>
          </div>

          {filteredLessons.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredLessons.map((lesson) => (
                <LessonCard
                  key={lesson.id}
                  lesson={lesson}
                  onOpen={setSelectedLesson}
                />
              ))}
            </div>
          ) : (
            <EmptyState message="No lessons match your search. Try clearing the filter." />
          )}
        </section>
      )}

      <LessonDialog
        lesson={selectedLesson}
        onClose={() => setSelectedLesson(null)}
      />
    </main>
  );
}

function LessonCard({
  lesson,
  matched = false,
  onOpen,
}: {
  lesson: StudioLessonSummary;
  matched?: boolean;
  onOpen: (lesson: StudioLessonSummary) => void;
}) {
  const format =
    lesson.attachmentsCount > 0
      ? "Resource"
      : lesson.summary?.toLowerCase().includes("video")
        ? "Video"
        : "Reading";

  return (
    <button
      className="flex h-full flex-col overflow-hidden rounded-4xl bg-background text-left shadow-soft transition-transform hover:-translate-y-1"
      onClick={() => onOpen(lesson)}
      type="button"
    >
      <div className="flex items-center justify-between bg-surface px-5 py-4">
        <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted">
          {format === "Video" ? (
            <Video aria-hidden className="size-4" />
          ) : format === "Resource" ? (
            <FileDown aria-hidden className="size-4" />
          ) : (
            <BookOpen aria-hidden className="size-4" />
          )}
          {format}
        </span>
        {matched ? (
          <span className="rounded-full bg-accent/10 px-2 py-0.5 text-2xs font-bold uppercase text-accent">
            Matched
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-extrabold leading-snug tracking-tight text-foreground">
          {lesson.title}
        </h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">
          {lesson.summary ?? "Open this lesson to view the full guidance."}
        </p>
      </div>
    </button>
  );
}

function LessonDialog({
  lesson,
  onClose,
}: {
  lesson: StudioLessonSummary | null;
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

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lesson, onClose]);

  if (!lesson) {
    return null;
  }

  return (
    <div
      aria-labelledby="studio-lesson-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 p-4 sm:items-center"
      role="dialog"
    >
      <button
        aria-label="Close lesson details"
        className="absolute inset-0"
        onClick={onClose}
        type="button"
      />
      <div className="relative z-1 max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-4xl bg-background p-6 shadow-menu">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2
              className="text-2xl font-extrabold tracking-tight text-foreground"
              id="studio-lesson-title"
            >
              {lesson.title}
            </h2>
            <p className="mt-2 text-sm text-muted">
              {lesson.summary ?? "Lesson details"}
            </p>
          </div>
          <Button
            aria-label="Close"
            onClick={onClose}
            size="icon"
            type="button"
            variant="outline"
          >
            <X aria-hidden className="size-4" />
          </Button>
        </div>
        <div className="space-y-4 text-sm leading-relaxed text-muted">
          <p>
            Full lesson content is authored in CMS. Open the linked task or
            programme module when you are ready to apply this guidance.
          </p>
          {lesson.attachmentsCount > 0 ? (
            <p className="rounded-2xl bg-surface px-4 py-3 text-foreground">
              This lesson includes {lesson.attachmentsCount} downloadable
              resource{lesson.attachmentsCount === 1 ? "" : "s"}.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div
      className={cn(
        "rounded-4xl border border-dashed border-border px-6 py-12 text-center",
      )}
    >
      <p className="text-sm text-muted">{message}</p>
    </div>
  );
}
