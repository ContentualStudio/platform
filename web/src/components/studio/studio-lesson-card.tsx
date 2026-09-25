"use client";

import * as React from "react";
import { ChevronDown, Lock, Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { studioFormatLabel, type StudioLessonCardModel } from "@/lib/studio";
import { cn } from "@/lib/utils";
import { tierDisplayName } from "@/schemas/billing.schema";

/**
 * The Studio's primary action styling. Exported because the same treatment is
 * needed on `<Link>`s (Browse all lessons) where a <button> is wrong — one
 * source of truth beats re-pasting the class string per call site.
 */
export const studioPrimaryButtonClass =
  "inline-flex min-h-[42px] items-center justify-center rounded-full bg-accent px-5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(249,86,22,0.18)] transition-[transform,background] hover:-translate-y-px hover:bg-[#e9470b]";

export function StudioPrimaryButton({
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
      className={cn(studioPrimaryButtonClass, className)}
      onClick={onClick}
      type={type}
    >
      {children}
    </button>
  );
}

export function StudioSecondaryButton({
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

export function StudioFilterField({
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

export function StudioLessonCard({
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
            {tierDisplayName(lesson.minimumTier)}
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
              Matches your day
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

export function StudioEmptyPanel({
  action,
  message,
}: {
  action?: React.ReactNode;
  /** Optional: omit when the section heading above already explains the state,
   * so the same sentence is not printed twice. */
  message?: string;
}) {
  return (
    <div className="rounded-[26px] border border-dashed border-border px-6 py-12 text-center">
      {message ? <p className="text-sm text-muted">{message}</p> : null}
      {action ? (
        <div className={cn("flex justify-center", message && "mt-5")}>
          {action}
        </div>
      ) : null}
    </div>
  );
}

/** Upgrade prompt for a locked lesson; the api has already withheld the body. */
function LessonGate({ lesson }: { lesson: StudioLessonCardModel }) {
  const plan = tierDisplayName(lesson.minimumTier);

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
          {plan} lesson
        </p>
        <h3 className="mt-2 text-2xl text-foreground">Unlock the full lesson</h3>
        <p className="mt-2.5 leading-relaxed text-muted">
          You can see this lesson because the whole Studio library is open to
          browse. Its full content opens on the {plan} plan.
        </p>
        <Link
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          href="/settings/account"
        >
          View {plan} plan
        </Link>
      </div>
    </div>
  );
}

export function LessonDialog({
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
                  Matches your day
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
