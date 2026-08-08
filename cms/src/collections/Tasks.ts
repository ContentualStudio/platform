import type { CollectionConfig } from "payload";
import { contentSyncHooks } from "../content-sync/hooks";
import {
  positiveIntegerValidator,
  taskContentTypeOptions,
  taskDayTypeOptions,
  validateTaskBeforePublish,
} from "./content-validation";

const optionsFrom = (values: readonly string[]) =>
  values.map((value) => ({
    label: value[0].toUpperCase() + value.slice(1),
    value,
  }));

export const Tasks: CollectionConfig = {
  slug: "tasks",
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
    beforeValidate: [validateTaskBeforePublish],
    ...contentSyncHooks("tasks"),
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
      name: "instructions",
      type: "richText",
    },
    {
      name: "contentType",
      type: "select",
      options: optionsFrom(taskContentTypeOptions),
      admin: {
        description:
          "The machine-readable content type emitted with task.completed.",
      },
    },
    {
      name: "programme",
      type: "relationship",
      relationTo: "programmes",
      required: true,
    },
    {
      name: "module",
      type: "relationship",
      relationTo: "modules",
      required: true,
    },
    {
      name: "dayNumber",
      type: "number",
      required: true,
      min: 1,
      validate: positiveIntegerValidator("dayNumber"),
    },
    {
      name: "orderWithinDay",
      type: "number",
      required: true,
      min: 1,
      validate: positiveIntegerValidator("orderWithinDay"),
    },
    {
      name: "dayType",
      type: "select",
      required: true,
      options: optionsFrom(taskDayTypeOptions),
    },
    {
      name: "timeEstimateMinutes",
      type: "number",
      required: true,
      min: 1,
      validate: positiveIntegerValidator("timeEstimateMinutes"),
    },
    {
      name: "publishSlot",
      type: "checkbox",
      defaultValue: false,
    },
    {
      name: "postNumber",
      type: "number",
      min: 1,
      validate: positiveIntegerValidator("postNumber"),
    },
    {
      name: "pausePrompt",
      type: "richText",
    },
    {
      name: "outputDescription",
      type: "richText",
    },
    {
      name: "lesson",
      type: "relationship",
      relationTo: "lessons",
      admin: {
        description: "Legacy relationship retained during module migration.",
      },
    },
  ],
};
