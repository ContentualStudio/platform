import { Injectable } from "@nestjs/common";
import { tierKeyOrFree, type TierKey } from "../billing/billing-tiers";
import { DataSource } from "typeorm";
import {
  lessonAccessible,
  type Entitlements,
} from "../billing/entitlement.service";

export interface StudioLessonSummary {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  attachmentsCount: number;
  /** Authored in the CMS: the lowest plan that opens the body and downloads. */
  minimumTier: TierKey;
  /** True when this user's plan does not open the body. Never hides the listing. */
  locked: boolean;
}

export type StudioLesson = StudioLessonSummary & {
  /**
   * The lesson body, or null when locked. Withheld on the server rather than
   * hidden in the UI, so the gate cannot be bypassed by reading the response.
   */
  body: unknown;
  attachmentsIds: string[];
};

interface StudioLessonRow {
  slug: string;
  sourceDocumentId: string;
  title: string;
  summary: string | null;
  attachmentsIds: string[] | null;
  body: unknown;
  minimumTier: string | null;
}

const LESSON_COLUMNS = `
  "slug", "sourceDocumentId", "title", "summary", "attachmentsIds", "body", "minimumTier"
`;

@Injectable()
export class StudioLessonsService {
  constructor(private readonly dataSource: DataSource) {}

  async listLessons(entitlements: Entitlements): Promise<StudioLessonSummary[]> {
    const rows = (await this.dataSource.query(`
      SELECT ${LESSON_COLUMNS}
      FROM "studio_lessons"
      ORDER BY "title"
    `)) as StudioLessonRow[];

    return rows.map((row) => summarise(row, entitlements));
  }

  async findLesson(
    id: string,
    entitlements: Entitlements,
  ): Promise<StudioLesson | undefined> {
    const rows = (await this.dataSource.query(
      `
      SELECT ${LESSON_COLUMNS}
      FROM "studio_lessons"
      WHERE "slug" = $1 OR "sourceDocumentId" = $1
      LIMIT 1
    `,
      [id],
    )) as StudioLessonRow[];

    const row = rows[0];

    if (!row) {
      return undefined;
    }

    const summary = summarise(row, entitlements);

    return {
      ...summary,
      body: summary.locked ? null : row.body,
      attachmentsIds: summary.locked ? [] : (row.attachmentsIds ?? []),
    };
  }
}

function summarise(
  row: StudioLessonRow,
  entitlements: Entitlements,
): StudioLessonSummary {
  const minimumTier = tierKeyOrFree(row.minimumTier);

  return {
    id: row.slug || row.sourceDocumentId,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    attachmentsCount: row.attachmentsIds?.length ?? 0,
    minimumTier,
    locked: !lessonAccessible(entitlements, minimumTier),
  };
}
