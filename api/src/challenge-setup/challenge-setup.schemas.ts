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
  platforms: z.array(z.enum(platformOptions)).min(1).max(2),
  postingGoal: z.enum(postingGoalOptions),
  weeklyCommitment: z.number().int().min(1).max(7),
  availableDays: z.array(z.enum(weekdayOptions)).min(1),
  sawTestimonial: z.boolean(),
  nicheDefined: z.enum(nicheOptions),
  contentType: z.enum(contentTypeOptions),
  followerRange: z.enum(followerRangeOptions),
  instagramConnected: z.boolean(),
  milestone: z.string().trim().max(500),
});

export type Stage2AnswersInput = z.infer<typeof stage2AnswersSchema>;

// A step is saved on its own so an abandoned session keeps its progress —
// completion is derived once every required field is present, exactly like
// stage 1.
export const stage2PartialAnswersSchema = stage2AnswersSchema.partial();

export type Stage2PartialAnswersInput = z.infer<
  typeof stage2PartialAnswersSchema
>;
