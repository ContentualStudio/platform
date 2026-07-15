import type { CollectionConfig } from "payload";

export const EngineRules: CollectionConfig = {
  slug: "engine-rules",
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "status", "updatedAt"],
  },
  versions: {
    drafts: {
      autosave: true,
    },
  },
  fields: [
    {
      name: "name",
      type: "text",
      required: true,
    },
    {
      name: "key",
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
      name: "rules",
      type: "json",
      required: true,
      defaultValue: {},
    },
  ],
};
