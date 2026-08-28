import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { DataSource, EntityManager } from "typeorm";
import { eventNameTokens } from "@contentual/content-engine-vocabulary";
import type { AuthenticatedUser } from "../auth/guards/session.guard";
import { ChallengeSetupEntity } from "../challenge-setup/entities/challenge-setup.entity";
import {
  PROGRAMME_CONTENT_READER,
  type ProgrammeContentReader,
} from "../challenge-setup/programmes/programme-content.repository";
import type { ProgrammeTask } from "../challenge-setup/programmes/programme-task-content";
import { localDateFor } from "../common/timezone";
import { ContentEventBatch, dispatchAfterCommit } from "../content-engine/event-batch";
import { ContentEventDispatcher } from "../content-engine/event-dispatcher";
import { ContentEventEmitter } from "../content-engine/event-emitter";
import { contentEventIds } from "../content-engine/event-ids";
import { returnedRows } from "../content-engine/returned-rows";
import { GamificationService } from "../gamification/gamification.service";
import { UserProfileEntity } from "../profile/entities/user-profile.entity";

// The idempotency guarantee and the task.completed/task.skipped emit gate in
// one: a task is completable (or skippable) once per user-local day.
const INSERT_TASK_PROGRESS_SQL = `
  INSERT INTO "programme_task_progress"
    ("assignmentId", "userId", "programmeId", "taskId", "outcome", "weekIndex", "contentType", "localDate")
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8::date)
  ON CONFLICT ("assignmentId", "taskId", "outcome", "localDate") DO NOTHING
  RETURNING "id"
`;

// DISTINCT matters: a task redone on a later day must not double-count
// towards the week's completion.
const COUNT_WEEK_COMPLETIONS_SQL = `
  SELECT COUNT(DISTINCT "taskId") AS "count"
  FROM "programme_task_progress"
  WHERE "assignmentId" = $1 AND "weekIndex" = $2 AND "outcome" = 'completed'
`;

// The week.completed emit gate — stops two concurrent completions of a
// week's last two tasks from both emitting.
const INSERT_WEEK_COMPLETION_SQL = `
  INSERT INTO "programme_week_completion" ("assignmentId", "userId", "programmeId", "weekIndex")
  VALUES ($1, $2, $3, $4)
  ON CONFLICT ("assignmentId", "weekIndex") DO NOTHING
  RETURNING "id"
`;

const COUNT_LIFETIME_COMPLETIONS_SQL = `
  SELECT COUNT(DISTINCT ("programmeId", "taskId")) AS "count"
  FROM "programme_task_progress"
  WHERE "userId" = $1 AND "outcome" = 'completed'
`;

// Run after the skip insert so the row just written counts. Skips reset at
// the most recent completion in this programme, or count from the beginning
// if there has never been one.
const COUNT_SKIPS_SINCE_LAST_COMPLETION_SQL = `
  SELECT COUNT(*) AS "count"
  FROM "programme_task_progress"
  WHERE "assignmentId" = $1 AND "outcome" = 'skipped'
    AND "recordedAt" > COALESCE(
      (SELECT MAX("recordedAt") FROM "programme_task_progress"
         WHERE "assignmentId" = $1 AND "outcome" = 'completed'),
      '-infinity'
    )
`;

export interface RecordOutcomeResult {
  readonly recorded: boolean;
}

@Injectable()
export class ProgrammeTaskService {
  private readonly logger = new Logger(ProgrammeTaskService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly eventEmitter: ContentEventEmitter,
    private readonly eventDispatcher: ContentEventDispatcher,
    private readonly gamification: GamificationService,
    @Inject(PROGRAMME_CONTENT_READER)
    private readonly contentReader: ProgrammeContentReader,
  ) {}

  async listTasks(user: AuthenticatedUser): Promise<ProgrammeTask[]> {
    return this.dataSource.transaction((manager) =>
      this.listAssignedTasks(manager, user),
    );
  }

  async completeTask(
    user: AuthenticatedUser,
    taskId: string,
  ): Promise<RecordOutcomeResult> {
    const batch = new ContentEventBatch();
    const recorded = await this.dataSource.transaction((manager) =>
      this.recordCompletion(manager, batch, user, taskId),
    );

    await dispatchAfterCommit(this.eventDispatcher, this.logger, batch.eventIds);

    return { recorded };
  }

  async skipTask(
    user: AuthenticatedUser,
    taskId: string,
  ): Promise<RecordOutcomeResult> {
    const batch = new ContentEventBatch();
    const recorded = await this.dataSource.transaction((manager) =>
      this.recordSkip(manager, batch, user, taskId),
    );

    await dispatchAfterCommit(this.eventDispatcher, this.logger, batch.eventIds);

    return { recorded };
  }

  private async loadContext(
    manager: EntityManager,
    user: AuthenticatedUser,
    taskId: string,
  ): Promise<{
    assignmentId: string;
    programmeId: string;
    programmeVersionId?: string;
    task: ProgrammeTask;
    localDate: string;
  }> {
    const assigned = await this.assignedProgramme(manager, user);

    const task = assigned.programmeVersionId
      ? await this.contentReader.findProgrammeTaskForVersion(
          assigned.programmeVersionId,
          taskId,
          manager,
        )
      : undefined;

    if (!task) {
      throw new NotFoundException({
        code: "UNKNOWN_TASK",
        message: "That task does not belong to the assigned programme.",
      });
    }

    if (!task.contentType?.trim()) {
      throw new NotFoundException({
        code: "PROGRAMME_CONTENT_INVALID",
        message: "The task has no authored content type.",
      });
    }

    const profile = await manager.findOneBy(UserProfileEntity, {
      userId: user.id,
    });
    const localDate = localDateFor(new Date(), profile?.timezone ?? "UTC");

    return {
      assignmentId: assigned.assignmentId,
      programmeId: assigned.programmeId,
      programmeVersionId: assigned.programmeVersionId,
      task,
      localDate,
    };
  }

  private async listAssignedTasks(
    manager: EntityManager,
    user: AuthenticatedUser,
  ): Promise<ProgrammeTask[]> {
    const assigned = await this.assignedProgramme(manager, user);

    return assigned.programmeVersionId
      ? this.contentReader.tasksForProgrammeVersion(
          assigned.programmeVersionId,
          manager,
        )
      : [];
  }

  private async assignedProgramme(
    manager: EntityManager,
    user: AuthenticatedUser,
  ): Promise<{
    assignmentId: string;
    programmeId: string;
    programmeVersionId?: string;
  }> {
    const setup = await manager.findOneBy(ChallengeSetupEntity, {
      userId: user.id,
    });

    if (!setup?.assignedProgrammeId || !setup.assignedProgrammeAssignmentId) {
      throw new NotFoundException({
        code: "NO_ASSIGNED_PROGRAMME",
        message: "No programme has been assigned yet.",
      });
    }

    if (!setup.programmeStartedAt) {
      throw new BadRequestException({
        code: "PROGRAMME_NOT_STARTED",
        message: "Begin the programme before recording tasks.",
      });
    }

    const programme = setup.assignedProgrammeVersionId
      ? await this.contentReader.findProgrammeVersion(
          setup.assignedProgrammeVersionId,
          manager,
        )
      : undefined;

    if (!programme) {
      throw new NotFoundException({
        code: "PROGRAMME_CONTENT_UNAVAILABLE",
        message: "The assigned programme content is unavailable.",
      });
    }

    return {
      assignmentId: setup.assignedProgrammeAssignmentId,
      programmeId: setup.assignedProgrammeId,
      programmeVersionId: setup.assignedProgrammeVersionId ?? undefined,
    };
  }

  // The idempotency gate shared by completion and skip — identical insert,
  // differing only by outcome.
  private async insertProgress(
    manager: EntityManager,
    user: AuthenticatedUser,
    assignmentId: string,
    programmeId: string,
    task: ProgrammeTask,
    outcome: "completed" | "skipped",
    localDate: string,
  ): Promise<boolean> {
    const [inserted] = returnedRows<{ id: string }>(
      await manager.query(INSERT_TASK_PROGRESS_SQL, [
        assignmentId,
        user.id,
        programmeId,
        task.id,
        outcome,
        task.weekIndex,
        task.contentType,
        localDate,
      ]),
    );

    return Boolean(inserted);
  }

  private async recordCompletion(
    manager: EntityManager,
    batch: ContentEventBatch,
    user: AuthenticatedUser,
    taskId: string,
  ): Promise<boolean> {
    const { assignmentId, programmeId, programmeVersionId, task, localDate } = await this.loadContext(
      manager,
      user,
      taskId,
    );

    if (!(await this.insertProgress(manager, user, assignmentId, programmeId, task, "completed", localDate))) {
      return false;
    }

    const completedEvent = await this.eventEmitter.emit(manager, {
      eventId: contentEventIds.taskCompleted({
        userId: user.id,
        assignmentId,
        programmeId,
        taskId: task.id,
        localDate,
      }),
      eventName: eventNameTokens.taskCompleted,
      payload: {
        userId: user.id,
        programmeId,
        taskId: task.id,
        contentType: task.contentType,
        ...(programmeVersionId ? { programmeVersionId } : {}),
      },
    });
    batch.add(completedEvent.id);

    await this.maybeCompleteWeek(
      manager,
      batch,
      user,
      assignmentId,
      programmeId,
      programmeVersionId,
      task.weekIndex,
    );

    const [{ count: lifetimeCompletions }] = (await manager.query(
      COUNT_LIFETIME_COMPLETIONS_SQL,
      [user.id],
    )) as { count: string }[];

    await this.gamification.recordTaskCompletion(manager, batch, {
      userId: user.id,
      localDate,
      lifetimeTaskCompletions: Number(lifetimeCompletions),
    });

    return true;
  }

  private async maybeCompleteWeek(
    manager: EntityManager,
    batch: ContentEventBatch,
    user: AuthenticatedUser,
    assignmentId: string,
    programmeId: string,
    programmeVersionId: string | undefined,
    weekIndex: number,
  ): Promise<void> {
    const weekTasks = programmeVersionId
      ? await this.contentReader.tasksForWeekVersion(
          programmeVersionId,
          weekIndex,
          manager,
        )
      : [];

    if (weekTasks.length === 0) {
      return;
    }

    const [{ count: weekCompletions }] = (await manager.query(
      COUNT_WEEK_COMPLETIONS_SQL,
      [assignmentId, weekIndex],
    )) as { count: string }[];

    if (Number(weekCompletions) < weekTasks.length) {
      return;
    }

    const [weekRow] = returnedRows<{ id: string }>(
      await manager.query(INSERT_WEEK_COMPLETION_SQL, [
        assignmentId,
        user.id,
        programmeId,
        weekIndex,
      ]),
    );

    if (!weekRow) {
      return;
    }

    const weekEvent = await this.eventEmitter.emit(manager, {
      eventId: contentEventIds.weekCompleted({
        userId: user.id,
        assignmentId,
        programmeId,
        weekIndex,
      }),
      eventName: eventNameTokens.weekCompleted,
      payload: { userId: user.id, programmeId, weekIndex },
    });
    batch.add(weekEvent.id);
  }

  private async recordSkip(
    manager: EntityManager,
    batch: ContentEventBatch,
    user: AuthenticatedUser,
    taskId: string,
  ): Promise<boolean> {
    const { assignmentId, programmeId, programmeVersionId, task, localDate } = await this.loadContext(
      manager,
      user,
      taskId,
    );

    if (!(await this.insertProgress(manager, user, assignmentId, programmeId, task, "skipped", localDate))) {
      return false;
    }

    // Run after the insert so this skip is counted.
    const [{ count: consecutiveSkipCount }] = (await manager.query(
      COUNT_SKIPS_SINCE_LAST_COMPLETION_SQL,
      [assignmentId],
    )) as { count: string }[];

    const skippedEvent = await this.eventEmitter.emit(manager, {
      eventId: contentEventIds.taskSkipped({
        userId: user.id,
        assignmentId,
        programmeId,
        taskId: task.id,
        localDate,
      }),
      eventName: eventNameTokens.taskSkipped,
      payload: {
        userId: user.id,
        programmeId,
        taskId: task.id,
        consecutiveSkipCount: Number(consecutiveSkipCount),
        ...(programmeVersionId ? { programmeVersionId } : {}),
      },
    });
    batch.add(skippedEvent.id);

    return true;
  }
}
