"use client";

/* oxlint-disable react/iframe-missing-sandbox -- Vimeo runs cross-origin and requires both scripts and same-origin for playback. */

import * as React from "react";
import {
  safeContentUrl,
  vimeoPlayerUrl,
  type StudioLessonDetail,
} from "@/lib/studio-lesson";
import { renderArticleBody } from "./studio-article";
import { ProgrammeResources } from "@/components/programme/programme-resources";
import { Button } from "@/components/ui/button";

export function LessonFailure({
  message,
  retry,
}: {
  message: string;
  retry: () => void;
}) {
  return (
    <div role="alert" className="rounded-3xl bg-surface p-6 text-center">
      <p className="mb-4 text-foreground">{message}</p>
      <Button onClick={retry}>Try again</Button>
    </div>
  );
}

function LessonVideo({
  lesson,
  retry,
}: {
  lesson: StudioLessonDetail;
  retry: () => void;
}) {
  const customControls = lesson.programmeVideo === true;
  const src = vimeoPlayerUrl(lesson.vimeoVideoId, customControls);
  const player = React.useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = React.useState(false);
  const [muted, setMuted] = React.useState(false);
  const [captions, setCaptions] = React.useState<{ language: string; label: string }[]>([]);
  const [captionLanguage, setCaptionLanguage] = React.useState("");
  const [position, setPosition] = React.useState(0);
  const [duration, setDuration] = React.useState(0);
  const frame = React.useRef<HTMLIFrameElement>(null);
  const [attempt, setAttempt] = React.useState(0);
  const [status, setStatus] = React.useState<"loading" | "ready" | "error">(
    "loading",
  );
  const send = React.useCallback((method: string, value?: number | string | boolean | { language: string; showing: boolean }) => {
    frame.current?.contentWindow?.postMessage(
      JSON.stringify({ method, value }),
      "https://player.vimeo.com",
    );
  }, []);
  React.useEffect(() => {
    const timer = window.setTimeout(() => setStatus("error"), 20000);
    function receive(event: MessageEvent) {
      if (
        event.origin !== "https://player.vimeo.com" ||
        event.source !== frame.current?.contentWindow
      )
        return;
      let data;
      try {
        data =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }
      if (data?.event === "ready" || data?.method === "ping") {
        clearTimeout(timer);
        setStatus("ready");
        send("addEventListener", "error");
        if (customControls) {
          for (const eventName of ["play", "pause", "ended", "timeupdate"]) {
            send("addEventListener", eventName);
          }
          send("getDuration");
          send("getTextTracks");
        }
      }
      if (data?.event === "play") setPlaying(true);
      if (data?.event === "pause" || data?.event === "ended") setPlaying(false);
      if (data?.method === "getDuration" && Number.isFinite(data.value)) {
        setDuration(data.value);
      }
      if (data?.method === "getTextTracks" && Array.isArray(data.value)) {
        const tracks: unknown[] = data.value;
        setCaptions(tracks.filter((track): track is { language: string; label: string } =>
          !!track && typeof track === "object" &&
          "language" in track && typeof track.language === "string" &&
          "label" in track && typeof track.label === "string"
        ));
      }
      if (data?.event === "timeupdate" && Number.isFinite(data.data?.seconds)) {
        setPosition(data.data.seconds);
        if (Number.isFinite(data.data.duration)) setDuration(data.data.duration);
      }
      if (data?.event === "error" && !["enableTextTrack", "disableTextTrack"].includes(data.data?.method)) {
        clearTimeout(timer);
        setStatus("error");
      }
    }
    window.addEventListener("message", receive);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("message", receive);
    };
  }, [attempt, customControls, send]);
  if (!src)
    return <LessonFailure message="This video is unavailable." retry={retry} />;
  return (
    <div ref={player} className="fullscreen:bg-background">
      {status === "error" ? (
        <LessonFailure
          message="The video could not start. Check your connection and try again."
          retry={() => {
            setPlaying(false);
            setMuted(false);
            setPosition(0);
            setDuration(0);
            setCaptionLanguage("");
            setStatus("loading");
            setAttempt(attempt + 1);
          }}
        />
      ) : null}
      {status === "loading" ? (
        <p role="status" className="mb-3 text-sm text-muted">
          Loading video…
        </p>
      ) : null}
      {/* Vimeo is a cross-origin player and needs scripts and its origin for playback. */}
      <iframe
        key={attempt}
        ref={frame}
        title={lesson.title}
        src={src}
        className={
          status === "error"
            ? "hidden"
            : "aspect-video w-full max-h-[calc(100dvh-8rem)] rounded-3xl bg-foreground"
        }
        sandbox={customControls
          ? "allow-scripts allow-same-origin allow-presentation"
          : "allow-scripts allow-same-origin allow-presentation allow-popups"}
        tabIndex={customControls ? -1 : undefined}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
        onLoad={() => send("ping")}
        onError={() => setStatus("error")}
      />
      {customControls && status === "ready" ? (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button onClick={() => send(playing ? "pause" : "play")}>
            {playing ? "Pause" : "Play"}
          </Button>
          <input
            aria-label="Seek video"
            className="min-w-28 flex-1 accent-accent"
            disabled={duration <= 0}
            type="range"
            min={0}
            max={duration}
            step={0.1}
            value={position}
            onChange={(event) => {
              const seconds = event.currentTarget.valueAsNumber;
              setPosition(seconds);
              send("setCurrentTime", seconds);
            }}
          />
          <Button variant="outline" onClick={() => {
            send("setMuted", !muted);
            setMuted(!muted);
          }}>
            {muted ? "Unmute" : "Mute"}
          </Button>
          {captions.length ? (
            <select
              aria-label="Captions"
              className="rounded-md border border-border bg-background px-2 py-2 text-sm"
              value={captionLanguage}
              onChange={(event) => {
                const language = event.currentTarget.value;
                setCaptionLanguage(language);
                if (language) send("enableTextTrack", { language, showing: true });
                else send("disableTextTrack");
              }}
            >
              <option value="">Captions off</option>
              {captions.map(({ language, label }) => <option key={language} value={language}>{label}</option>)}
            </select>
          ) : null}
          {typeof document !== "undefined" && document.fullscreenEnabled ? (
            <Button variant="outline" onClick={() => {
              const request = document.fullscreenElement
                ? document.exitFullscreen()
                : player.current?.requestFullscreen();
              void request?.catch(() => {});
            }}>
              Fullscreen
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function LessonTemplate({
  lesson,
  retry,
}: {
  lesson: StudioLessonDetail;
  retry: () => void;
}) {
  const url = safeContentUrl(lesson.templateUrl);
  const [busy, setBusy] = React.useState(false);
  const [previewError, setPreviewError] = React.useState(false);
  const [error, setError] = React.useState(false);
  const controller = React.useRef<AbortController | null>(null);
  React.useEffect(() => () => controller.current?.abort(), []);
  async function download() {
    if (!url || busy) return;
    setBusy(true);
    setError(false);
    controller.current = new AbortController();
    try {
      const response = await fetch(url, { signal: controller.current.signal });
      if (!response.ok) throw new Error("Download failed");
      const blob = await response.blob();
      if (!blob.type.includes("pdf")) throw new Error("Invalid PDF");
      const local = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = local;
      anchor.download = `${lesson.slug}.pdf`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(local), 1000);
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === "AbortError"))
        setError(true);
    } finally {
      setBusy(false);
    }
  }
  if (!url)
    return (
      <LessonFailure
        message="This template is unavailable. Try loading the lesson again."
        retry={retry}
      />
    );
  return (
    <div className="grid items-center gap-7 rounded-3xl bg-surface p-6 md:grid-cols-2">
      <div>
        {previewError ? (
          <LessonFailure
            message="The preview could not load. Try loading the lesson again."
            retry={retry}
          />
        ) : null}
        <object
          onError={() => setPreviewError(true)}
          data={url}
          type="application/pdf"
          aria-label="PDF template preview"
          className="aspect-4/5 w-full rounded-lg bg-background"
        >
          <p className="p-4 text-sm text-muted">
            Your browser cannot display this PDF. Download it to view the
            template.
          </p>
        </object>
      </div>
      <div>
        <p className="text-xs font-bold uppercase text-accent">PDF template</p>
        <h3 className="mt-2 type-section-title">
          Ready to use in your next planning session
        </h3>
        <p className="my-4 text-muted">{lesson.summary}</p>
        <Button disabled={busy} onClick={download}>
          {busy ? "Downloading…" : "Download PDF"}
        </Button>
        {error ? (
          <div className="mt-4">
            <LessonFailure
              message="The PDF could not download. Check your connection and try again."
              retry={download}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function LessonContent({
  lesson,
  retry,
}: {
  lesson: StudioLessonDetail;
  retry: () => void;
}) {
  if (lesson.lessonType === "template")
    return <LessonTemplate lesson={lesson} retry={retry} />;
  if (lesson.lessonType !== "article")
    return (
      <>
        <LessonVideo lesson={lesson} retry={retry} />
        {lesson.attachments?.length ? (
          <section className="mt-6">
            <h3 className="mb-3 type-card-title">Downloads</h3>
            <ProgrammeResources resources={lesson.attachments} />
          </section>
        ) : null}
      </>
    );
  return (
    renderArticleBody(lesson.body) ?? (
      <LessonFailure message="This article could not load." retry={retry} />
    )
  );
}
