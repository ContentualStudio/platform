// Stable programme presentation contract shared by the matcher, the mirror
// reader, and the test fixture. Production Welcome content is read from the
// published Payload -> app-Postgres mirror by ProgrammeContentRepository.
// The catalogue below remains the server-side matcher input; it is not used as
// authored runtime content after a programme has been assigned.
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
  ctaText?: string;
  track?: string;
  milestones?: unknown[];
  insightMoments?: unknown[];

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
  {
    id: "first-take",
    title: "First Take",
    description:
      "The entry point to Contentual for complete beginners who have never posted with intention.",
    features: [
      { icon: "clock", label: "21-Day First Publish Programme" },
      { icon: "calendar", label: "Batch, publish, and build a repeatable workflow" },
    ],
    difficulty: 1,
    level: "Beginner",
    durationLabel: "3 Weeks",
    durationDays: 21,
    snapshot: [
      { label: "Duration", value: "21 days" },
      { label: "Cadence", value: "One task per day" },
      { label: "Focus", value: "First publish & repeatable workflow" },
    ],
    expectations: {
      title: "What to honestly expect",
      body: "This is for someone who has thought about starting to post content for months but has never done it with intention. Expect 30 to 150 minutes per day, a first real filming session on Day 6, a first live publish on Day 7, and ten published posts plus a 30-day forward plan by Day 21.",
    },
    ctaText: "Start First Take",
    track: "starter",
    // This metadata is only the server-side assignment boundary. The
    // authored programme copy and schedule are resolved from Payload after
    // assignment. Complete beginners are selected explicitly in the matcher
    // rather than competing with the legacy score-based catalogue.
    suitedFor: {
      maxWeeklyCommitment: 7,
      followerRanges: ["0–100", "101–500"],
      nicheDefined: ["Not yet", "Partially"],
    },
  },
];

export function findProgramme(id: string): Programme | undefined {
  return programmeContent.find((programme) => programme.id === id);
}
