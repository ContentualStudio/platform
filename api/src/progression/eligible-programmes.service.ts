import { Inject, Injectable } from "@nestjs/common";
import { DataSource } from "typeorm";
import type { AuthenticatedUser } from "../auth/guards/session.guard";
import {
  PROGRAMME_CONTENT_READER,
  type ProgrammeContentReader,
} from "../challenge-setup/programmes/programme-content.repository";
import { ProgrammeEnrolmentService } from "../programme-enrolment/programme-enrolment.service";

// DISTINCT ON keeps the earliest unlock per programme: a rule that fires twice
// for the same user must not put the same programme in the list twice, and the
// first unlock is the one the newly-unlocked watermark should be compared to.
const SELECT_UNLOCKS_SQL = `
  SELECT DISTINCT ON ("programmeId")
         "programmeId", "createdAt"
  FROM "engine_programme_unlock"
  WHERE "userId" = $1
  ORDER BY "programmeId", "createdAt"
`;

const SELECT_LAST_VIEWED_SQL = `
  SELECT "lastViewedAt"
  FROM "user_eligible_programmes_view"
  WHERE "userId" = $1
`;

const UPSERT_LAST_VIEWED_SQL = `
  INSERT INTO "user_eligible_programmes_view" ("userId", "lastViewedAt")
  VALUES ($1, $2)
  ON CONFLICT ("userId") DO UPDATE SET "lastViewedAt" = EXCLUDED."lastViewedAt"
`;

export interface EligibleProgramme {
  /** The key every other surface and the start path use. Never a name. */
  readonly slug: string;
  readonly title: string;
  readonly track: string | null;
  readonly durationDays: number;
  readonly durationLabel: string;
  readonly description: string;
  /** True when an unlock record put this programme within reach. */
  readonly unlocked: boolean;
  readonly unlockedAt: string | null;
  /** Unlocked since the user last opened the list. */
  readonly newlyUnlocked: boolean;
  /** The user's running programme: shown as active, offered no start. */
  readonly active: boolean;
}

@Injectable()
export class EligibleProgrammesService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly enrolments: ProgrammeEnrolmentService,
    @Inject(PROGRAMME_CONTENT_READER)
    private readonly contentReader: ProgrammeContentReader,
  ) {}

  /**
   * Every programme this user may currently start.
   *
   * Note on gating: the ticket splits programmes into always-selectable and
   * unlock-gated, but the mirror carries no gate flag yet, so every active
   * programme is treated as always-selectable. Unlock records are still read,
   * deduplicated and surfaced — they drive the unlocked and newly-unlocked
   * treatment. When a gate flag lands, the only change here is filtering the
   * gated rows out of `open` before the merge; the unlock half already works.
   */
  async listForUser(user: AuthenticatedUser): Promise<EligibleProgramme[]> {
    const [open, identities, unlocks, lastViewedAt, enrolment] =
      await Promise.all([
        this.contentReader.listActiveProgrammes(),
        this.contentReader.activeProgrammeIdentities(),
        this.unlocksFor(user.id),
        this.lastViewedAt(user.id),
        this.enrolments.findActiveForUser(user.id),
      ]);

    // Effect rows reference the mirror document id; everything user-facing is
    // keyed by slug. An unlock whose programme is missing or no longer active
    // has no identity here and drops out silently — never an error.
    const slugForDocument = new Map(
      identities.map((identity) => [identity.sourceDocumentId, identity.slug]),
    );

    const unlockedAtBySlug = new Map<string, Date>();
    for (const unlock of unlocks) {
      const slug = slugForDocument.get(unlock.programmeId);

      if (slug) {
        unlockedAtBySlug.set(slug, unlock.createdAt);
      }
    }

    const activeSlug = enrolment?.programmeSlug ?? null;

    return open.map((programme) => {
      const unlockedAt = unlockedAtBySlug.get(programme.id) ?? null;

      return {
        slug: programme.id,
        title: programme.title,
        track: programme.track ?? null,
        durationDays: programme.durationDays,
        durationLabel: programme.durationLabel,
        description: programme.description,
        unlocked: unlockedAt !== null,
        unlockedAt: unlockedAt?.toISOString() ?? null,
        newlyUnlocked:
          unlockedAt !== null &&
          (lastViewedAt === null || unlockedAt > lastViewedAt),
        active: programme.id === activeSlug,
      };
    });
  }

  /**
   * The single eligibility answer every start surface consults.
   *
   * Deliberately derived from `listForUser` rather than a second query: two
   * implementations of "may this user start this" would eventually disagree,
   * and the one guarding enrolment is the one that must not be wrong.
   */
  async isEligible(user: AuthenticatedUser, slug: string): Promise<boolean> {
    const eligible = await this.listForUser(user);

    return eligible.some((programme) => programme.slug === slug);
  }

  /** Moves the newly-unlocked watermark to now. */
  async markSeen(user: AuthenticatedUser, seenAt = new Date()): Promise<void> {
    await this.dataSource.query(UPSERT_LAST_VIEWED_SQL, [user.id, seenAt]);
  }

  private async unlocksFor(
    userId: string,
  ): Promise<{ programmeId: string; createdAt: Date }[]> {
    const rows = (await this.dataSource.query(SELECT_UNLOCKS_SQL, [userId])) as {
      programmeId: string;
      createdAt: Date | string;
    }[];

    return rows.map((row) => ({
      programmeId: row.programmeId,
      createdAt: new Date(row.createdAt),
    }));
  }

  private async lastViewedAt(userId: string): Promise<Date | null> {
    const [row] = (await this.dataSource.query(SELECT_LAST_VIEWED_SQL, [
      userId,
    ])) as { lastViewedAt: Date | string }[];

    return row ? new Date(row.lastViewedAt) : null;
  }
}
