import type { CollectionConfig } from "payload";
import { contentSyncHooks } from "../content-sync/hooks";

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
  hooks: contentSyncHooks("tasks"),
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
      name: "lesson",
      type: "relationship",
      relationTo: "lessons",
    },
  ],
};
