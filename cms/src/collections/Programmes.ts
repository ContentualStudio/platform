import type { CollectionConfig } from "payload";
import { contentSyncHooks } from "../content-sync/hooks";
import {
  difficultyOptions,
  experienceLevelOptions,
  insightMomentTriggerOptions,
  positiveIntegerValidator,
  programmeTrackOptions,
  validateProgrammeBeforePublish,
} from "./content-validation";

const optionsFrom = (values: readonly string[]) =>
  values.map((value) => ({ label: value, value }));

export const Programmes: CollectionConfig = {
  slug: "programmes",
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "status", "updatedAt"],
  },
  versions: {
    drafts: {
      autosave: true,
    },
  },
  hooks: {
    beforeValidate: [validateProgrammeBeforePublish],
    ...contentSyncHooks("programmes"),
  },
  fields: [
    {
      name: "title",
      type: "text",
      required: true,
    },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
    },
    {
      name: "description",
      type: "textarea",
    },
    {
      name: "durationDays",
      type: "number",
      required: true,
      min: 1,
      validate: positiveIntegerValidator("durationDays"),
    },
    {
      name: "experienceLevel",
      type: "select",
      required: true,
      options: optionsFrom(experienceLevelOptions),
    },
    {
      name: "difficulty",
      type: "select",
      required: true,
      options: optionsFrom(difficultyOptions),
    },
    {
      name: "track",
      type: "select",
      required: true,
      options: optionsFrom(programmeTrackOptions),
    },
    {
      name: "founderVideoUrl",
      type: "text",
    },
    {
      name: "expectations",
      type: "richText",
    },
    {
      name: "ctaText",
      type: "text",
    },
    {
      name: "milestones",
      type: "array",
      fields: [
        {
          name: "name",
          type: "text",
          required: true,
        },
        {
          name: "triggerDay",
          type: "number",
          required: true,
          min: 1,
          validate: positiveIntegerValidator("triggerDay"),
        },
        {
          name: "copy",
          type: "richText",
          required: true,
        },
      ],
    },
    {
      name: "insightMoments",
      type: "array",
      fields: [
        {
          name: "triggerType",
          type: "select",
          required: true,
          options: optionsFrom(insightMomentTriggerOptions),
        },
        {
          name: "triggerCondition",
          type: "textarea",
          required: true,
        },
        {
          name: "copy",
          type: "richText",
          required: true,
        },
      ],
    },
    {
      name: "lessons",
      type: "relationship",
      relationTo: "lessons",
      hasMany: true,
      admin: {
        description: "Legacy relationship retained during module migration.",
      },
    },
  ],
};
