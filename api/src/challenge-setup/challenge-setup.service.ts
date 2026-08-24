import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, EntityManager, Repository } from "typeorm";
import { eventNameTokens } from "@contentual/content-engine-vocabulary";
import type { AuthenticatedUser } from "../auth/guards/session.guard";
import { ContentEventBatch, dispatchAfterCommit } from "../content-engine/event-batch";
import { ContentEventDispatcher } from "../content-engine/event-dispatcher";
import { ContentEventEmitter } from "../content-engine/event-emitter";
import { contentEventIds } from "../content-engine/event-ids";
import { UserProfileEntity } from "../profile/entities/user-profile.entity";
import { stage1AnswersSchema } from "../profile/profile.schemas";
import {
  stage2AnswersSchema,
  Stage2PartialAnswersInput,
} from "./challenge-setup.schemas";
import { ChallengeSetupEntity } from "./entities/challenge-setup.entity";
import type { Programme } from "./programmes/programme-content";
import {
  PROGRAMME_CONTENT_READER,
  type ProgrammeContentQueryable,
  type ProgrammeContentReader,
} from "./programmes/programme-content.repository";
import { scheduleDayOne } from "./programmes/schedule";
import { ProgrammeMatcher } from "./programmes/programme-matcher";
import type { ProgrammeMatchResult } from "./programmes/programme-matching.types";

export interface ChallengeSetupStatus {
  setupCompleted: boolean;
  programmeAssignedAt: string | null;
  programmeStarted: boolean;
  day1ScheduledFor: string | null;
  programmeCompleted: boolean;
  assignedProgramme: Programme | null;
  answers: {
    platforms: string[] | null;
    postingGoal: string | null;
    weeklyCommitment: number | null;
    availableDays: string[] | null;
    sawTestimonial: boolean | null;
    nicheDefined: string | null;
    contentType: string | null;
    followerRange: string | null;
    instagramConnected: boolean | null;
    milestone: string | null;
  };
}

@Injectable()
export class ChallengeSetupService {
  private readonly logger = new Logger(ChallengeSetupService.name);

  constructor(
    @InjectRepository(ChallengeSetupEntity)
    private readonly setupRepository: Repository<ChallengeSetupEntity>,
    @InjectRepository(UserProfileEntity)
    private readonly profileRepository: Repository<UserProfileEntity>,
    private readonly matcher: ProgrammeMatcher,
    private readonly dataSource: DataSource,
    private readonly eventEmitter: ContentEventEmitter,
    private readonly eventDispatcher: ContentEventDispatcher,
    @Inject(PROGRAMME_CONTENT_READER)
    private readonly contentReader: ProgrammeContentReader,
  ) {}

  async getStatus(user: AuthenticatedUser): Promise<ChallengeSetupStatus> {
    const setup = await this.setupRepository.findOneBy({ userId: user.id });
    return this.toStatus(setup);
  }

  // Completion is the only moment matching runs, and it runs exactly once per
  // user. Everything it depends on — the locked setup row, the profile, the
  // published-content check and the write — happens inside one transaction, so
  // there is no window in which a user is "completed" without an assignment,
  // or assigned to a programme whose content does not exist.
  async completeStage2(user: AuthenticatedUser): Promise<ChallengeSetupStatus> {
    const setup = await this.dataSource.transaction((manager) =>
      this.assignProgramme(manager, user),
    );

    return this.toStatus(setup);
  }

  private async assignProgramme(
    manager: EntityManager,
    user: AuthenticatedUser,
  ): Promise<ChallengeSetupEntity> {
    // The lock is taken before the completion check, not after: two concurrent
    // submissions must not both read "not yet completed" and both match.
    const setup = await manager.findOne(ChallengeSetupEntity, {
      where: { userId: user.id },
      lock: { mode: "pessimistic_write" },
    });

    if (setup?.setupCompletedAt && setup.assignedProgrammeId) {
      // The initial assignment is immutable. It is deliberately *not* compared
      // against the current configuration — a tree released since then would
      // otherwise silently rewrite a user's programme.
      return setup;
    }

    const profile = await manager.findOneBy(UserProfileEntity, {
      userId: user.id,
    });

    if (!profile) {
      throw this.incompleteStage1Error();
    }

    if (!setup) {
      throw this.incompleteStage2Error();
    }

    // Both stages are re-validated from storage before matching. The database
    // columns are all nullable — a half-finished or since-emptied answer set
    // must never reach the matcher as a silently widened `string | null`.
    const stage1 = stage1AnswersSchema.safeParse({
      // Stage 1 persists the name on the account, not the profile row.
      name: user.name,
      userType: profile.userType,
      region: profile.region,
      timezone: profile.timezone,
      platforms: profile.platforms,
      experienceLevel: profile.experienceLevel,
      postingFrequency: profile.postingFrequency,
      mainGoal: profile.mainGoal,
      biggestChallenge: profile.biggestChallenge,
    });

    if (!stage1.success) {
      throw this.incompleteStage1Error();
    }

    const stage2 = stage2AnswersSchema.safeParse({
      platforms: setup.platforms,
      postingGoal: setup.postingGoal,
      weeklyCommitment: setup.weeklyCommitment,
      availableDays: setup.availableDays,
      sawTestimonial: setup.sawTestimonial ?? false,
      nicheDefined: setup.nicheDefined,
      contentType: setup.contentType,
      followerRange: setup.followerRange,
      instagramConnected: setup.instagramConnected ?? false,
      milestone: setup.milestone ?? "",
    });

    if (!stage2.success) {
      throw this.incompleteStage2Error();
    }

    const result = this.matcher.match({
      stage1: stage1.data,
      stage2: stage2.data,
    });

    // Reads through the transaction's manager so the availability check and the
    // assignment observe the same snapshot.
    await this.requirePublished(result, manager);

    const completedAt = new Date();
    setup.setupCompletedAt = completedAt;
    setup.assignedProgrammeId = result.programmeSlug;
    setup.programmeAssignedAt = completedAt;
    setup.matchAlgorithmVersion = result.algorithmVersion;
    setup.matchLeafId = result.leafId;

    return manager.save(setup);
  }

  // A step is saved on its own so an abandoned session keeps its progress.
  // Partial saves never complete Stage 2 or invoke matching; that only happens
  // through the explicit final submission endpoint.
  async saveStage2Answers(
    user: AuthenticatedUser,
    input: Stage2PartialAnswersInput,
  ): Promise<ChallengeSetupStatus> {
    if (Object.keys(input).length === 0) {
      // Nothing to write, so nothing to serialize against: an empty save is a
      // status read.
      return this.toStatus(
        await this.setupRepository.findOneBy({ userId: user.id }),
      );
    }

    const setup = await this.dataSource.transaction((manager) =>
      this.writeStage2Answers(manager, user, input),
    );

    return this.toStatus(setup);
  }

  // Takes the same row lock completion takes, for the same reason. Checking
  // `setupCompletedAt` and then writing as two unsynchronized statements would
  // leave a window where a completion commits in between, and the write lands
  // on answers that an immutable assignment was already derived from.
  private async writeStage2Answers(
    manager: EntityManager,
    user: AuthenticatedUser,
    input: Stage2PartialAnswersInput,
  ): Promise<ChallengeSetupEntity | null> {
    const locked = await manager.findOne(ChallengeSetupEntity, {
      where: { userId: user.id },
      lock: { mode: "pessimistic_write" },
    });

    if (locked?.setupCompletedAt) {
      throw new ConflictException({
        code: "SETUP_ALREADY_COMPLETED",
        message: "Setup is already complete and can no longer be changed.",
      });
    }

    // No row yet means no assignment can exist either — completion refuses a
    // missing setup — so the first save is free to insert.
    await manager.upsert(
      ChallengeSetupEntity,
      { userId: user.id, ...input },
      ["userId"],
    );

    return manager.findOneBy(ChallengeSetupEntity, { userId: user.id });
  }

  // The authored content for the user's assigned programme, for the Welcome
  // Page. Resolved by id from the content mirror — no name is ever hardcoded.
  //
  // Known temporary gap: the matcher now assigns published *slugs* (currently
  // "first-take"), which the in-memory catalogue below does not contain, so
  // this throws until the mirror-backed content reader lands. The assignment
  // itself is valid; only its presentation is pending. Hardcoding a
  // "first-take" entry into the catalogue would be the wrong fix — see
  // docs/superpowers/plans/2026-08-21-one-programme-matching.md, Task 8.
  async getWelcomeContent(user: AuthenticatedUser): Promise<Programme> {
    const setup = await this.setupRepository.findOneBy({ userId: user.id });
    const programme = setup?.assignedProgrammeId
      ? await this.contentReader.findProgramme(setup.assignedProgrammeId)
      : undefined;

    if (!programme) {
      throw new NotFoundException({
        code: "NO_ASSIGNED_PROGRAMME",
        message: "No programme has been assigned yet.",
      });
    }

    return programme;
  }

  // "Begin Programme" — idempotent. The first call records the start, anchors
  // Day 1 to the user's next local day and unlocks task access; repeat calls
  // (double-tap, ret). return the same already-started status without starting
  // a second time or rescheduling Day 1.
  //
  // The start is also the Content Engine's `programme.started` source of truth,
  // so the fact and its event are written in one transaction: an event can
  // never describe a start that rolled back, and a start can never commit
  // without its event. Delivery to the evaluator happens after that transaction
  // resolves — see below.
  async beginProgramme(user: AuthenticatedUser): Promise<ChallengeSetupStatus> {
    const batch = new ContentEventBatch();
    const setup = await this.dataSource.transaction((manager) =>
      this.startProgramme(manager, user, batch),
    );

    // The programme genuinely started (or already had) and its events are
    // durably stored; a dispatch failure here is logged and swallowed rather
    // than failing the request, which would misreport a committed fact.
    await dispatchAfterCommit(this.eventDispatcher, this.logger, batch.eventIds);

    return this.toStatus(setup);
  }

  // Runs entirely inside the caller's transaction. Every read and write uses
  // the transaction's manager, including the event emit — a repository bound to
  // the default connection would write outside the transaction and break the
  // all-or-nothing guarantee.
  private async startProgramme(
    manager: EntityManager,
    user: AuthenticatedUser,
    batch: ContentEventBatch,
  ): Promise<ChallengeSetupEntity | null> {
    const setup = await manager.findOneBy(ChallengeSetupEntity, {
      userId: user.id,
    });

    if (!setup?.assignedProgrammeId) {
      throw new NotFoundException({
        code: "NO_ASSIGNED_PROGRAMME",
        message: "Finish the setup questionnaire before beginning.",
      });
    }

    if (
      !(await this.contentReader.findProgramme(
        setup.assignedProgrammeId,
        manager,
      ))
    ) {
      throw new NotFoundException({
        code: "PROGRAMME_CONTENT_UNAVAILABLE",
        message: "The assigned programme is not currently published.",
      });
    }

    if (setup.programmeStartedAt) {
      return setup;
    }

    const profile = await manager.findOneBy(UserProfileEntity, {
      userId: user.id,
    });
    const timezone = profile?.timezone ?? "UTC";
    const now = new Date();
    const day1 = scheduleDayOne(now, timezone);

    // Conditional write guards the idempotency race: a concurrent second
    // request finds programmeStartedAt already set and updates nothing.
    const result = await manager
      .createQueryBuilder()
      .update(ChallengeSetupEntity)
      .set({ programmeStartedAt: now, day1ScheduledFor: day1 })
      .where("userId = :userId", { userId: user.id })
      .andWhere("programmeStartedAt IS NULL")
      .execute();

    if (result.affected === 0) {
      // Lost the race — return whatever the winner committed. The winner emits
      // the event; emitting here too would double-count the same start.
      return manager.findOneBy(ChallengeSetupEntity, { userId: user.id });
    }

    // Derived from the fact, not generated: a retried request produces the same
    // ID and the outbox insert becomes a no-op instead of a second event.
    const event = await this.eventEmitter.emit(manager, {
      eventId: contentEventIds.programmeStarted({
        userId: user.id,
        programmeId: setup.assignedProgrammeId,
      }),
      eventName: eventNameTokens.programmeStarted,
      payload: {
        userId: user.id,
        programmeId: setup.assignedProgrammeId,
      },
    });
    batch.add(event.id);

    setup.programmeStartedAt = now;
    setup.day1ScheduledFor = day1;
    return setup;
  }

  private async toStatus(
    setup: ChallengeSetupEntity | null,
  ): Promise<ChallengeSetupStatus> {
    const programme = setup?.assignedProgrammeId
      ? ((await this.contentReader.findProgramme(setup.assignedProgrammeId)) ??
        null)
      : null;

    return {
      setupCompleted: Boolean(setup?.setupCompletedAt),
      programmeAssignedAt: setup?.programmeAssignedAt?.toISOString() ?? null,
      programmeStarted: Boolean(setup?.programmeStartedAt),
      day1ScheduledFor: setup?.day1ScheduledFor?.toISOString() ?? null,
      programmeCompleted: Boolean(setup?.programmeCompletedAt),
      assignedProgramme: programme,
      answers: {
        platforms: setup?.platforms ?? null,
        postingGoal: setup?.postingGoal ?? null,
        weeklyCommitment: setup?.weeklyCommitment ?? null,
        availableDays: setup?.availableDays ?? null,
        sawTestimonial: setup?.sawTestimonial ?? null,
        nicheDefined: setup?.nicheDefined ?? null,
        contentType: setup?.contentType ?? null,
        followerRange: setup?.followerRange ?? null,
        instagramConnected: setup?.instagramConnected ?? null,
        milestone: setup?.milestone ?? null,
      },
    };
  }

  // A configured slug with no published mirror row is a deployment or content
  // defect, never a user-facing condition: the user answered everything
  // correctly. Failing here — before any completion state is written — is what
  // keeps a stored assignment a promise the app can actually keep.
  private async requirePublished(
    result: ProgrammeMatchResult,
    // Required, not optional: omitting it would silently read outside the
    // caller's transaction.
    queryable: ProgrammeContentQueryable,
  ): Promise<void> {
    const published = await this.contentReader.findProgramme(
      result.programmeSlug,
      queryable,
    );

    if (published) {
      return;
    }

    this.logger.error(
      `Matched programme is not published: slug=${result.programmeSlug} algorithmVersion=${result.algorithmVersion} leafId=${result.leafId}`,
    );

    throw new InternalServerErrorException({
      code: "PROGRAMME_CONTENT_UNAVAILABLE",
      message: "The assigned programme is not available.",
    });
  }

  private incompleteStage1Error() {
    return new BadRequestException({
      code: "INCOMPLETE_STAGE1",
      message: "Finish your profile before matching.",
    });
  }

  private incompleteStage2Error() {
    return new BadRequestException({
      code: "INCOMPLETE_STAGE2",
      message: "Answer every required Stage 2 question before matching.",
    });
  }
}
