import type { CollectionConfig } from "payload";
import { contentSyncHooks } from "../content-sync/hooks";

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
      name: "paidOnly",
      type: "checkbox",
      defaultValue: false,
      admin: {
        description:
          "Gate the body and downloads behind a paid plan (Creator or Pro). The lesson still appears in the library for everyone; free members see an upgrade prompt in place of the content.",
      },
    },
  ],
};
