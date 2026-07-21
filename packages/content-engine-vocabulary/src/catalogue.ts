import { z } from "zod";

export const eventNames = [
  "task.completed",
  "task.skipped",
  "programme.started",
  "programme.completed",
  "programme.count_reached",
  "streak.reached",
  "streak.broken",
  "streak.resumed",
  "week.completed",
  "level.changed",
  "platform.connected",
  "follower.milestone",
] as const;

export const operators = ["eq", "neq", "in", "gte", "lte"] as const;
export const conditionSources = ["event", "user"] as const;
export const effectTypes = [
  "suggest_programme",
  "unlock_programme",
  "prompt_call",
  "award_badge",
  "in-app-message",
  "grant_call",
] as const;
export const dedupeScopes = [
  "once_per_user",
  "once_per_user_per_programme",
  "every_time",
] as const;
export const userAttributeNames = [
  "subscription_status",
  "user_type",
  "experience_level",
  "is_founding_creator",
  "lifetime_task_completions",
  "programmes_completed",
] as const;
export const levelNames = [
  "Bronze",
  "Silver",
  "Gold",
  "Platinum",
  "Champion",
] as const;

export const eventNameSchema = z.enum(eventNames);
export const operatorSchema = z.enum(operators);
export const conditionSourceSchema = z.enum(conditionSources);
export const effectTypeSchema = z.enum(effectTypes);
export const dedupeScopeSchema = z.enum(dedupeScopes);
export const userAttributeNameSchema = z.enum(userAttributeNames);
export const levelNameSchema = z.enum(levelNames);

export type EventName = z.infer<typeof eventNameSchema>;
export type Operator = z.infer<typeof operatorSchema>;
export type ConditionSource = z.infer<typeof conditionSourceSchema>;
export type EffectType = z.infer<typeof effectTypeSchema>;
export type DedupeScope = z.infer<typeof dedupeScopeSchema>;
export type UserAttributeName = z.infer<typeof userAttributeNameSchema>;
export type FieldType = "string" | "number" | "boolean";

export interface FieldDefinition {
  readonly type: FieldType;
}

const requiredId = z.string().trim().min(1);
const nonNegativeInteger = z.number().int().nonnegative();
const positiveInteger = z.number().int().positive();

export const eventPayloadSchemas = {
  "task.completed": z
    .object({
      userId: requiredId,
      programmeId: requiredId,
      taskId: requiredId,
      contentType: requiredId,
    })
    .strict(),
  "task.skipped": z
    .object({
      userId: requiredId,
      programmeId: requiredId,
      taskId: requiredId,
      consecutiveSkipCount: nonNegativeInteger,
    })
    .strict(),
  "programme.started": z
    .object({ userId: requiredId, programmeId: requiredId })
    .strict(),
  "programme.completed": z
    .object({ userId: requiredId, programmeId: requiredId })
    .strict(),
  "programme.count_reached": z
    .object({ userId: requiredId, count: positiveInteger })
    .strict(),
  "streak.reached": z
    .object({ userId: requiredId, streakLength: positiveInteger })
    .strict(),
  "streak.broken": z
    .object({ userId: requiredId, priorLength: positiveInteger })
    .strict(),
  "streak.resumed": z.object({ userId: requiredId }).strict(),
  "week.completed": z
    .object({
      userId: requiredId,
      programmeId: requiredId,
      weekIndex: positiveInteger,
    })
    .strict(),
  "level.changed": z
    .object({
      userId: requiredId,
      newLevel: levelNameSchema,
      previousLevel: levelNameSchema,
    })
    .strict(),
  "platform.connected": z
    .object({ userId: requiredId, platform: requiredId })
    .strict(),
  "follower.milestone": z
    .object({
      userId: requiredId,
      tier: z.union([z.literal(100), z.literal(1_000), z.literal(10_000)]),
      followerCount: nonNegativeInteger,
    })
    .strict(),
} as const satisfies Record<EventName, z.ZodType>;

const eventFields = {
  "task.completed": {
    userId: { type: "string" },
    programmeId: { type: "string" },
    taskId: { type: "string" },
    contentType: { type: "string" },
  },
  "task.skipped": {
    userId: { type: "string" },
    programmeId: { type: "string" },
    taskId: { type: "string" },
    consecutiveSkipCount: { type: "number" },
  },
  "programme.started": {
    userId: { type: "string" },
    programmeId: { type: "string" },
  },
  "programme.completed": {
    userId: { type: "string" },
    programmeId: { type: "string" },
  },
  "programme.count_reached": {
    userId: { type: "string" },
    count: { type: "number" },
  },
  "streak.reached": {
    userId: { type: "string" },
    streakLength: { type: "number" },
  },
  "streak.broken": {
    userId: { type: "string" },
    priorLength: { type: "number" },
  },
  "streak.resumed": { userId: { type: "string" } },
  "week.completed": {
    userId: { type: "string" },
    programmeId: { type: "string" },
    weekIndex: { type: "number" },
  },
  "level.changed": {
    userId: { type: "string" },
    newLevel: { type: "string" },
    previousLevel: { type: "string" },
  },
  "platform.connected": {
    userId: { type: "string" },
    platform: { type: "string" },
  },
  "follower.milestone": {
    userId: { type: "string" },
    tier: { type: "number" },
    followerCount: { type: "number" },
  },
} as const satisfies Record<EventName, Record<string, FieldDefinition>>;

export const userAttributeFields = {
  subscription_status: { type: "string" },
  user_type: { type: "string" },
  experience_level: { type: "string" },
  is_founding_creator: { type: "boolean" },
  lifetime_task_completions: { type: "number" },
  programmes_completed: { type: "number" },
} as const satisfies Record<UserAttributeName, FieldDefinition>;

export const operatorDefinitions = {
  eq: { valueCardinality: "single", fieldTypes: ["string", "number", "boolean"] },
  neq: { valueCardinality: "single", fieldTypes: ["string", "number", "boolean"] },
  in: { valueCardinality: "list", fieldTypes: ["string", "number", "boolean"] },
  gte: { valueCardinality: "single", fieldTypes: ["number"] },
  lte: { valueCardinality: "single", fieldTypes: ["number"] },
} as const satisfies Record<
  Operator,
  {
    readonly valueCardinality: "single" | "list";
    readonly fieldTypes: readonly FieldType[];
  }
>;

const effects = Object.fromEntries(
  effectTypes.map((name) => [name, { authorTimeAllowed: name !== "grant_call" }]),
) as Record<EffectType, { readonly authorTimeAllowed: boolean }>;

const events = Object.fromEntries(
  eventNames.map((name) => [
    name,
    { schema: eventPayloadSchemas[name], fields: eventFields[name] },
  ]),
) as {
  readonly [Name in EventName]: {
    readonly schema: (typeof eventPayloadSchemas)[Name];
    readonly fields: (typeof eventFields)[Name];
  };
};

export const contentEngineCatalogue = {
  events,
  operators: operatorDefinitions,
  conditionSources,
  userAttributes: userAttributeFields,
  effects,
  dedupeScopes,
} as const;

export type ContentEngineCatalogue = typeof contentEngineCatalogue;

export type EventPayload<Name extends EventName> = z.infer<
  (typeof eventPayloadSchemas)[Name]
>;
