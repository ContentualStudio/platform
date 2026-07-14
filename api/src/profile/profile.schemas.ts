import { z } from "zod";

export const userTypeOptions = [
  "Independent Creator",
  "Business Owner",
  "Marketing Manager",
] as const;

export const platformOptions = [
  "Instagram",
  "TikTok",
  "YouTube",
  "LinkedIn",
  "X / Twitter",
  "Facebook",
] as const;

export const experienceLevelOptions = [
  "Just getting started (0 to 3 months)",
  "Consistent Beginner (3 to 6 months)",
  "Intermediate (6 to 18 months)",
  "Experienced 2+ years",
  "On-and-off",
] as const;

export const postingFrequencyOptions = [
  "Daily",
  "A few times a week",
  "Weekly",
  "A few times a month",
  "Rarely",
] as const;

export const mainGoalOptions = [
  "Grow my audience",
  "Be more consistent",
  "Improve my content",
  "Increase engagement",
  "Build my business",
] as const;

export const biggestChallengeOptions = [
  "Staying consistent",
  "Running out of ideas",
  "Finding time",
  "Editing content",
  "Growing an audience",
] as const;

const supportedTimezones = new Set(Intl.supportedValuesOf("timeZone"));

export const stage1AnswersSchema = z.object({
  name: z.string().trim().min(1).max(120),
  userType: z.enum(userTypeOptions),
  region: z.string().trim().min(2).max(56),
  timezone: z.string().refine((value) => supportedTimezones.has(value), {
    message: "Unrecognized timezone.",
  }),
  platforms: z.array(z.enum(platformOptions)).min(1),
  experienceLevel: z.enum(experienceLevelOptions),
  postingFrequency: z.enum(postingFrequencyOptions),
  mainGoal: z.enum(mainGoalOptions),
  biggestChallenge: z.enum(biggestChallengeOptions),
});

export type Stage1AnswersInput = z.infer<typeof stage1AnswersSchema>;

// Each field is still fully validated when present, but a step can be saved
// on its own — completion is a derived fact (all fields eventually present),
// not a single one-shot submission.
export const stage1PartialAnswersSchema = stage1AnswersSchema.partial();

export type Stage1PartialAnswersInput = z.infer<
  typeof stage1PartialAnswersSchema
>;

export const profileUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    bio: z.string().trim().max(280).nullable().optional(),
    region: z.string().trim().min(2).max(56).optional(),
    timezone: z
      .string()
      .refine((value) => supportedTimezones.has(value), {
        message: "Unrecognized timezone.",
      })
      .optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one profile field is required.",
  });

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

export const notificationPreferencesSchema = z
  .object({
    dailyTaskNotice: z.boolean(),
    badgeEarned: z.boolean(),
    streakAtRisk: z.boolean(),
    milestoneReached: z.boolean(),
  })
  .strict();

export type NotificationPreferencesInput = z.infer<
  typeof notificationPreferencesSchema
>;

export const themePreferenceSchema = z
  .object({
    theme: z.enum(["light", "dark", "system"]),
  })
  .strict();

export type ThemePreferenceInput = z.infer<typeof themePreferenceSchema>;
