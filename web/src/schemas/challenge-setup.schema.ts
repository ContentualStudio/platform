import { z } from "zod";

export const platformOptions = [
  "Instagram",
  "TikTok",
  "YouTube",
  "LinkedIn",
  "Facebook",
  "X (Twitter)",
  "Pinterest",
  "Other",
] as const;

export type PlatformOption = (typeof platformOptions)[number];

export const postingGoalOptions = [
  "Daily",
  "5 times per week",
  "3–4 times per week",
  "1–2 times per week",
  "Just getting started",
] as const;

export const weekdayOptions = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export type Weekday = (typeof weekdayOptions)[number];

export const nicheOptions = ["Yes", "Partially", "Not yet"] as const;

export const contentTypeOptions = [
  "Educational",
  "Entertainment",
  "Lifestyle",
  "Business",
  "Personal Brand",
  "Product Reviews",
  "Tutorials",
  "Vlogs",
  "Other",
] as const;

export const followerRangeOptions = [
  "0–100",
  "101–500",
  "501–1,000",
  "1,001–5,000",
  "5,001–10,000",
  "10,000+",
] as const;

export const stage2AnswersSchema = z.object({
  platforms: z
    .array(z.enum(platformOptions))
    .min(1, "Choose at least one.")
    .max(2, "Choose no more than two platforms."),
  postingGoal: z.enum(postingGoalOptions, { message: "Please choose one." }),
  weeklyCommitment: z.number().int().min(1).max(7),
  availableDays: z
    .array(z.enum(weekdayOptions))
    .min(1, "Choose at least one day."),
  sawTestimonial: z.boolean(),
  nicheDefined: z.enum(nicheOptions, { message: "Please choose one." }),
  contentType: z.enum(contentTypeOptions, { message: "Please choose one." }),
  followerRange: z.enum(followerRangeOptions, {
    message: "Please choose one.",
  }),
  instagramConnected: z.boolean(),
  milestone: z.string().trim().max(500),
});

export type Stage2Answers = z.infer<typeof stage2AnswersSchema>;

// A step is saved on its own, so the outgoing payload only ever carries
// whichever field the user just answered.
export const stage2PartialAnswersSchema = stage2AnswersSchema.partial();

export type Stage2PartialAnswers = z.infer<typeof stage2PartialAnswersSchema>;

// ── Assigned programme (authored content mirror) ──

export const programmeFeatureSchema = z.object({
  icon: z.enum(["clock", "calendar", "spark", "target"]),
  label: z.string(),
});

export const programmeSnapshotStatSchema = z.object({
  label: z.string(),
  value: z.string(),
});

export const programmeSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  features: z.array(programmeFeatureSchema),
  difficulty: z.number(),
  level: z.string(),
  durationLabel: z.string(),
  durationDays: z.number(),
  // Optional authored fields — omitted by the Welcome Page when absent.
  founderVideo: z
    .object({ vimeoId: z.string(), title: z.string().optional() })
    .optional(),
  snapshot: z.array(programmeSnapshotStatSchema).optional(),
  expectations: z.object({ title: z.string(), body: z.string() }).optional(),
});

export type Programme = z.infer<typeof programmeSchema>;

export const challengeSetupStatusSchema = z.object({
  setupCompleted: z.boolean(),
  programmeAssignedAt: z.string().nullable(),
  programmeStarted: z.boolean(),
  day1ScheduledFor: z.string().nullable(),
  programmeCompleted: z.boolean(),
  assignedProgramme: programmeSchema.nullable(),
  answers: z.object({
    platforms: z.array(z.string()).nullable(),
    postingGoal: z.string().nullable(),
    weeklyCommitment: z.number().nullable(),
    availableDays: z.array(z.string()).nullable(),
    sawTestimonial: z.boolean().nullable(),
    nicheDefined: z.string().nullable(),
    contentType: z.string().nullable(),
    followerRange: z.string().nullable(),
    instagramConnected: z.boolean().nullable(),
    milestone: z.string().nullable(),
  }),
});

export type ChallengeSetupStatus = z.infer<typeof challengeSetupStatusSchema>;

// A blank status for a user who hasn't started the questionnaire yet, so pages
// don't hand-roll the null-filled shape (which would drift from the schema).
export const emptyChallengeSetupStatus: ChallengeSetupStatus = {
  setupCompleted: false,
  programmeAssignedAt: null,
  programmeStarted: false,
  day1ScheduledFor: null,
  programmeCompleted: false,
  assignedProgramme: null,
  answers: {
    platforms: null,
    postingGoal: null,
    weeklyCommitment: null,
    availableDays: null,
    sawTestimonial: null,
    nicheDefined: null,
    contentType: null,
    followerRange: null,
    instagramConnected: null,
    milestone: null,
  },
};
