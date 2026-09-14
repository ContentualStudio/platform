import type { CollectionConfig } from "payload";
import { contentSyncHooks } from "../content-sync/hooks";
import { programmeTierOptions } from "./content-validation";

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
  hooks: contentSyncHooks("lessons"),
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
      name: "body",
      type: "richText",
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
      options: programmeTierOptions.map((value) => ({ label: value, value })),
      admin: {
        description:
          "The lowest plan that opens the body and downloads. The lesson still appears in the library for everyone; members below this plan see an upgrade prompt instead.",
      },
    },
  ],
};
