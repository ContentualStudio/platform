export const syncedCollections = [
  "lessons",
  "programmes",
  "tasks",
  "engine-rules",
] as const;

export type SyncedCollection = (typeof syncedCollections)[number];

// How a projected value is bound into the mirror INSERT. The kind drives both
// the SQL cast and the encoding of the JavaScript value into a pg parameter.
export type MirrorColumnKind = "jsonb" | "text" | "text[]";

export interface SourceDocument {
  id: number | string;
  updatedAt: string;
  _status?: "draft" | "published";
  [key: string]: unknown;
}

export interface MirrorProjection {
  collection: SyncedCollection;
  columns: Record<string, MirrorColumnKind>;
  publishedAt: string;
  sourceDocumentId: string;
  sourceUpdatedAt: string;
  table: string;
  values: Record<string, unknown>;
}

interface SyncMapping {
  columns: Record<string, MirrorColumnKind>;
  project: (document: SourceDocument) => Record<string, unknown>;
  table: string;
}

function relationId(value: unknown): string | null {
  if (typeof value === "number" || typeof value === "string") {
    return String(value);
  }

  if (
    value &&
    typeof value === "object" &&
    "id" in value &&
    (typeof value.id === "number" || typeof value.id === "string")
  ) {
    return String(value.id);
  }

  return null;
}

function relationIds(value: unknown): string[] {
  return Array.isArray(value)
    ? value.map(relationId).filter((id): id is string => id !== null)
    : [];
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

// Each mapping owns only its document-to-row projection and the column types
// that projection produces. The hook, queue, retry, audit, and backfill
// machinery is deliberately collection-agnostic: adding a synced collection
// means adding an entry here plus its mirror table, nothing else.
const mappings: Record<SyncedCollection, SyncMapping> = {
  lessons: {
    table: "studio_lessons",
    columns: {
      slug: "text",
      title: "text",
      summary: "text",
      body: "jsonb",
      pdfTemplateId: "text",
    },
    project: (document) => ({
      slug: text(document.slug),
      title: text(document.title),
      summary: text(document.summary),
      body: document.body ?? null,
      pdfTemplateId: relationId(document.pdfTemplate),
    }),
  },
  programmes: {
    table: "programme",
    columns: {
      slug: "text",
      title: "text",
      description: "text",
      lessonIds: "text[]",
    },
    project: (document) => ({
      slug: text(document.slug),
      title: text(document.title),
      description: text(document.description),
      lessonIds: relationIds(document.lessons),
    }),
  },
  tasks: {
    table: "programme_tasks",
    columns: {
      slug: "text",
      title: "text",
      instructions: "jsonb",
      lessonId: "text",
    },
    project: (document) => ({
      slug: text(document.slug),
      title: text(document.title),
      instructions: document.instructions ?? null,
      lessonId: relationId(document.lesson),
    }),
  },
  "engine-rules": {
    table: "engine_rules",
    columns: {
      key: "text",
      name: "text",
      description: "text",
      rules: "jsonb",
    },
    project: (document) => ({
      key: text(document.key),
      name: text(document.name),
      description: text(document.description),
      rules: document.rules ?? {},
    }),
  },
};

export function isSyncedCollection(value: string): value is SyncedCollection {
  return syncedCollections.includes(value as SyncedCollection);
}

export function projectDocument(
  collection: SyncedCollection,
  document: SourceDocument,
): MirrorProjection {
  const mapping = mappings[collection];

  return {
    collection,
    columns: mapping.columns,
    // Payload's core draft model has no immutable published-at field. Until a
    // content collection adds one, the successful published revision time is
    // the only correct timestamp available to the mirror.
    publishedAt: document.updatedAt,
    sourceDocumentId: String(document.id),
    sourceUpdatedAt: document.updatedAt,
    table: mapping.table,
    values: mapping.project(document),
  };
}

export function mirrorTableFor(collection: SyncedCollection): string {
  return mappings[collection].table;
}
