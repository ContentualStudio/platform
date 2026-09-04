import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { DataSource, EntityManager } from "typeorm";
import { eventNameTokens } from "@contentual/content-engine-vocabulary";
import type { AuthenticatedUser } from "../auth/guards/session.guard";
import { ContentEventBatch, dispatchAfterCommit } from "../content-engine/event-batch";
import { ContentEventDispatcher } from "../content-engine/event-dispatcher";
import { ContentEventEmitter } from "../content-engine/event-emitter";
import { contentEventIds } from "../content-engine/event-ids";
import { returnedRows } from "../content-engine/returned-rows";
import { ProgrammeEnrolmentService } from "../programme-enrolment/programme-enrolment.service";

// Locks this user's setup row for the duration of their completion work,
// which is what makes the minted completionOrdinal exact under concurrency.
const SELECT_SETUP_FOR_UPDATE_SQL = `
  SELECT "assignedProgrammeId", "programmeStartedAt", "assignedProgrammeVersionId",
         "assignedProgrammeAssignmentId"
  FROM "challenge_setup"
  WHERE "userId" = $1
  FOR UPDATE
`;

// The programme.completed emit gate and the programme.count_reached ordinal
// mint in one statement.
const INSERT_COMPLETION_SQL = `
  INSERT INTO "programme_completion"
    ("assignmentId", "userId", "programmeId", "programmeVersionId", "completionOrdinal")
  SELECT $2, $1, $3, $4, COALESCE(MAX("completionOrdinal"), 0) + 1
  FROM "programme_completion"
  WHERE "userId" = $1
  ON CONFLICT ("assignmentId") DO NOTHING
  RETURNING "completionOrdinal"
`;

const UPDATE_COMPLETED_AT_SQL = `
  UPDATE "challenge_setup" SET "programmeCompletedAt" = now() WHERE "userId" = $1
`;

interface SetupRow {
  assignedProgrammeId: string | null;
  assignedProgrammeVersionId?: string | null;
  assignedProgrammeAssignmentId?: string | null;
  programmeStartedAt: Date | null;
}

export interface CompleteProgrammeResult {
  readonly recorded: boolean;
}

@Injectable()
export class ProgressionService {
  private readonly logger = new Logger(ProgressionService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly eventEmitter: ContentEventEmitter,
    private readonly eventDispatcher: ContentEventDispatcher,
    private readonly enrolments: ProgrammeEnrolmentService,
  ) {}

  async completeProgramme(
    user: AuthenticatedUser,
  ): Promise<CompleteProgrammeResult> {
    const batch = new ContentEventBatch();
    const recorded = await this.dataSource.transaction((manager) =>
      this.completeProgrammeInTransaction(manager, batch, user.id),
    );

    await dispatchAfterCommit(this.eventDispatcher, this.logger, batch.eventIds);

    return { recorded };
  }

  // Public with this exact signature so a future auto-trigger (once the task
  // set backing week/programme progress is a real mirror rather than a mock)
  // becomes a second caller of this method, never a second emit site.
  async completeProgrammeInTransaction(
    manager: EntityManager,
    batch: ContentEventBatch,
    userId: string,
  ): Promise<boolean> {
    const [setup] = (await manager.query(SELECT_SETUP_FOR_UPDATE_SQL, [
      userId,
    ])) as SetupRow[];

    if (!setup?.assignedProgrammeId || !setup.assignedProgrammeAssignmentId) {
      throw new NotFoundException({
        code: "NO_ASSIGNED_PROGRAMME",
        message: "No programme has been assigned yet.",
      });
    }

    if (!setup.programmeStartedAt) {
      throw new BadRequestException({
        code: "PROGRAMME_NOT_STARTED",
        message: "Begin the programme before completing it.",
      });
    }

    const programmeId = setup.assignedProgrammeId;

    const [inserted] = returnedRows<{ completionOrdinal: number }>(
      await manager.query(INSERT_COMPLETION_SQL, [
        userId,
        setup.assignedProgrammeAssignmentId,
        programmeId,
        setup.assignedProgrammeVersionId ?? null,
      ]),
    );

    if (!inserted) {
      return false;
    }

    // Bookkeeping only, written after the gate.
    await manager.query(UPDATE_COMPLETED_AT_SQL, [userId]);
    await this.enrolments.completeActiveInTransaction(manager, userId);

    const completedEvent = await this.eventEmitter.emit(manager, {
      eventId: contentEventIds.programmeCompleted({
        userId,
        programmeId,
        assignmentId: setup.assignedProgrammeAssignmentId,
      }),
      eventName: eventNameTokens.programmeCompleted,
      payload: {
        userId,
        programmeId,
        ...(setup.assignedProgrammeVersionId
          ? { programmeVersionId: setup.assignedProgrammeVersionId }
          : {}),
      },
    });
    batch.add(completedEvent.id);

    const countEvent = await this.eventEmitter.emit(manager, {
      eventId: contentEventIds.programmeCountReached({
        userId,
        count: inserted.completionOrdinal,
      }),
      eventName: eventNameTokens.programmeCountReached,
      payload: { userId, count: inserted.completionOrdinal },
    });
    batch.add(countEvent.id);

    return true;
  }
}
