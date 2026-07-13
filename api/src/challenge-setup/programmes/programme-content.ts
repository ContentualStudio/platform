// In-memory mock of the read-only Payload -> app-Postgres content mirror.
//
// The Welcome Page reads authored, per-programme content from here. When
// Content Engine's Payload->Postgres publish sync lands, this constant is
// replaced by a query against the mirror table — the shape below is the
// contract the Welcome Page depends on, so keep it stable.
//
// Optional authored fields (founderVideo, expectations, any snapshot item)
// may be absent; the Welcome Page omits whatever is missing rather than
// breaking its layout. No consumer may hardcode a programme name — always
// resolve content by the assigned programme id.

export interface ProgrammeFeature {
  icon: "clock" | "calendar" | "spark" | "target";
  label: string;
}

export interface ProgrammeSnapshotStat {
  label: string;
  value: string;
}

export interface FounderVideo {
  // Vimeo id; the Welcome Page builds an autoplay-off player embed from it.
  vimeoId: string;
  title?: string;
}

export interface ExpectationsCard {
  title: string;
  body: string;
}

export interface Programme {
  id: string;
  title: string;
  description: string;

  // Recommendation-card presentation (mockup "Here are some custom challenges").
  features: ProgrammeFeature[];
  difficulty: number; // 1..5, rendered as stars
  level: "Beginner" | "Intermediate" | "Advanced";
  durationLabel: string;
  durationDays: number;

  // Welcome Page authored content. All optional — omit when absent.
  founderVideo?: FounderVideo;
  snapshot?: ProgrammeSnapshotStat[];
  expectations?: ExpectationsCard;

  // Matcher inputs (see programme-matcher.ts).
  suitedFor: {
    maxWeeklyCommitment: number;
    followerRanges: string[];
    nicheDefined: Array<"Yes" | "Partially" | "Not yet">;
  };
}

export const programmeContent: Programme[] = [
  {
    id: "15-day-jumpstart",
    title: "15 Day Jumpstart",
    description:
      "If you struggle to stay consistent. Let's help you channel your creativity into results.",
    features: [
      { icon: "clock", label: "15-Day Consistency Sprint" },
      {
        icon: "calendar",
        label: "Daily micro-prompts + Accountability Streaks",
      },
    ],
    difficulty: 1,
    level: "Beginner",
    durationLabel: "2 Weeks",
    durationDays: 15,
    founderVideo: { vimeoId: "76979871", title: "A word from our founder" },
    snapshot: [
      { label: "Duration", value: "15 days" },
      { label: "Cadence", value: "1 task per day" },
      { label: "Focus", value: "Consistency & momentum" },
    ],
    expectations: {
      title: "What to honestly expect",
      body: "This is a sprint, not a miracle. Show up for a few minutes each day, expect a couple of awkward posts early on, and trust the streak. Results compound — most creators feel the shift by the second week.",
    },
    suitedFor: {
      maxWeeklyCommitment: 4,
      followerRanges: ["0–100", "101–500", "501–1,000"],
      nicheDefined: ["Not yet", "Partially"],
    },
  },
  {
    id: "30-day-foundation",
    title: "30 Day Foundation",
    description:
      "Build a repeatable content system. Find your voice, your niche, and a rhythm you can sustain.",
    features: [
      { icon: "target", label: "Niche & positioning workshop" },
      { icon: "calendar", label: "Weekly content batching plan" },
    ],
    difficulty: 3,
    level: "Intermediate",
    durationLabel: "4 Weeks",
    durationDays: 30,
    founderVideo: { vimeoId: "76979871", title: "A word from our founder" },
    snapshot: [
      { label: "Duration", value: "30 days" },
      { label: "Cadence", value: "4–5 tasks per week" },
      { label: "Focus", value: "Systems & positioning" },
    ],
    expectations: {
      title: "What to honestly expect",
      body: "Real systems take real reps. You'll batch, ship, and review every week — some weeks will feel like a grind. Stick with it and you'll leave with a content engine you can run on autopilot.",
    },
    suitedFor: {
      maxWeeklyCommitment: 5,
      followerRanges: ["501–1,000", "1,001–5,000", "5,001–10,000"],
      nicheDefined: ["Partially", "Yes"],
    },
  },
  {
    id: "30-day-growth",
    title: "30 Day Growth",
    description:
      "For creators ready to scale. Double down on what works and turn reach into real momentum.",
    features: [
      { icon: "spark", label: "Data-led content optimization" },
      { icon: "target", label: "Audience growth playbook" },
    ],
    difficulty: 5,
    level: "Advanced",
    durationLabel: "4 Weeks",
    durationDays: 30,
    // Deliberately no founderVideo/expectations here to exercise the Welcome
    // Page's "omit absent optional fields" behavior.
    snapshot: [
      { label: "Duration", value: "30 days" },
      { label: "Cadence", value: "Daily" },
      { label: "Focus", value: "Scaling what works" },
    ],
    suitedFor: {
      maxWeeklyCommitment: 7,
      followerRanges: ["5,001–10,000", "10,000+"],
      nicheDefined: ["Yes"],
    },
  },
];

export function findProgramme(id: string): Programme | undefined {
  return programmeContent.find((programme) => programme.id === id);
}
