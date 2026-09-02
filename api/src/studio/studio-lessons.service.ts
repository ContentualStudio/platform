import { Injectable } from "@nestjs/common";
import { DataSource } from "typeorm";

export interface StudioLessonSummary {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  attachmentsCount: number;
}

interface StudioLessonRow {
  slug: string;
  sourceDocumentId: string;
  title: string;
  summary: string | null;
  attachmentsIds: string[] | null;
  body: unknown;
}

@Injectable()
export class StudioLessonsService {
  constructor(private readonly dataSource: DataSource) {}

  async listLessons(): Promise<StudioLessonSummary[]> {
    const rows = (await this.dataSource.query(`
      SELECT "slug", "sourceDocumentId", "title", "summary", "attachmentsIds", "body"
      FROM "studio_lessons"
      ORDER BY "title"
    `)) as StudioLessonRow[];

    return rows.map((row) => ({
      id: row.slug || row.sourceDocumentId,
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      attachmentsCount: row.attachmentsIds?.length ?? 0,
    }));
  }

  async findLesson(id: string): Promise<
    | (StudioLessonSummary & {
        body: unknown;
      })
    | undefined
  > {
    const rows = (await this.dataSource.query(
      `
      SELECT "slug", "sourceDocumentId", "title", "summary", "attachmentsIds", "body"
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

    return {
      id: row.slug || row.sourceDocumentId,
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      attachmentsCount: row.attachmentsIds?.length ?? 0,
      body: row.body,
    };
  }
}
