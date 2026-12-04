import type { CollectionConfig } from "payload";
import { contentSyncHooks } from "../content-sync/hooks";
import {
  experienceLevelOptions,
  lessonPlatformOptions,
  lessonTypeOptions,
  optionsFrom,
  positiveIntegerValidator,
  programmeTierOptions,
  taskContentTypeOptions,
  validateLessonBeforePublish,
} from "./content-validation";
import {
  normaliseVimeoReference,
  validateVimeoReference,
} from "./vimeo-reference";

const shownForLessonTypes =
  (...types: readonly string[]) =>
  (data: Record<string, unknown> | undefined) =>
    types.includes(String(data?.lessonType));

export const Lessons: CollectionConfig = {
  slug: "lessons",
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
    ...contentSyncHooks("lessons"),
    beforeValidate: [validateLessonBeforePublish],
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
      name: "summary",
      type: "textarea",
    },
    {
      name: "lessonType",
      type: "select",
      required: true,
      options: optionsFrom(lessonTypeOptions),
    },
    {
      name: "skillLevel",
      type: "select",
      options: optionsFrom(experienceLevelOptions),
    },
    {
      name: "platforms",
      type: "select",
      hasMany: true,
      options: lessonPlatformOptions.map((option) => ({
        label: option.label,
        value: option.value,
      })),
    },
    {
      name: "contentType",
      type: "select",
      options: optionsFrom(taskContentTypeOptions),
      admin: {
        description:
          "Optional. Set it only when the lesson is specific to one medium; leave blank for lessons that apply to any medium. Studio nudges a lesson to creators working on its content type.",
      },
    },
    {
      name: "programmeRelevance",
      type: "relationship",
      relationTo: "programmes",
      hasMany: true,
    },
    {
      name: "programmeDayStart",
      type: "number",
      min: 1,
      validate: positiveIntegerValidator("programmeDayStart"),
    },
    {
      name: "programmeDayEnd",
      type: "number",
      min: 1,
      validate: positiveIntegerValidator("programmeDayEnd"),
    },
    {
      name: "body",
      type: "richText",
      admin: {
        condition: shownForLessonTypes("article"),
      },
    },
    {
      name: "vimeoVideoId",
      // Label only: renaming the field itself would need a DB migration.
      label: "Vimeo share link",
      type: "text",
      validate: validateVimeoReference,
      hooks: {
        beforeValidate: [({ value }) => normaliseVimeoReference(value)],
      },
      admin: {
        condition: shownForLessonTypes("video", "masterclass"),
        description:
          "Paste the Vimeo share link. Unlisted videos need the hash after the ID (e.g. https://vimeo.com/123456789/abc123def4) or they will not play.",
      },
    },
    {
      name: "videoDurationSeconds",
      label: "Video duration (seconds)",
      type: "number",
      min: 1,
      validate: positiveIntegerValidator("videoDurationSeconds"),
      admin: {
        condition: shownForLessonTypes("video", "masterclass"),
        description: "Enter the video's total runtime in seconds. For example, 7:48 is 468 seconds.",
      },
    },
    {
      name: "templateFile",
      type: "relationship",
      relationTo: "media",
      admin: {
        condition: shownForLessonTypes("template"),
      },
    },
    {
      name: "attachments",
      type: "relationship",
      relationTo: "media",
      hasMany: true,
      admin: {
        description:
          "Ordered lesson resources. Existing PDF templates are migrated into this list.",
      },
    },
    {
      name: "minimumTier",
      type: "select",
      required: true,
      defaultValue: "free",
      options: optionsFrom(programmeTierOptions),
      admin: {
        description:
          "The lowest plan that opens the body and downloads. The lesson still appears in the library for everyone; members below this plan see an upgrade prompt instead.",
      },
    },
  ],
};
