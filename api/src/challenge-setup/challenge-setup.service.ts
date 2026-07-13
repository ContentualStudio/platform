import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import type { AuthenticatedUser } from "../auth/guards/session.guard";
import { UserProfileEntity } from "../profile/entities/user-profile.entity";
import {
  stage2AnswersSchema,
  Stage2PartialAnswersInput,
} from "./challenge-setup.schemas";
import { ChallengeSetupEntity } from "./entities/challenge-setup.entity";
import { findProgramme, type Programme } from "./programmes/programme-content";
import { scheduleDayOne } from "./programmes/schedule";
import { ProgrammeMatcher } from "./programmes/programme-matcher";

export interface ChallengeSetupStatus {
  setupCompleted: boolean;
  programmeAssignedAt: string | null;
  programmeStarted: boolean;
  day1ScheduledFor: string | null;
  assignedProgramme: Programme | null;
  answers: {
    platforms: string[] | null;
    postingGoal: string | null;
    weeklyCommitment: number | null;
    nicheDefined: string | null;
    contentType: string | null;
    followerRange: string | null;
    instagramConnected: boolean | null;
    milestone: string | null;
  };
}

@Injectable()
export class ChallengeSetupService {
  constructor(
    @InjectRepository(ChallengeSetupEntity)
    private readonly setupRepository: Repository<ChallengeSetupEntity>,
    @InjectRepository(UserProfileEntity)
    private readonly profileRepository: Repository<UserProfileEntity>,
    private readonly matcher: ProgrammeMatcher,
  ) {}

  async getStatus(user: AuthenticatedUser): Promise<ChallengeSetupStatus> {
    const setup = await this.setupRepository.findOneBy({ userId: user.id });
    return this.toStatus(setup);
  }

  async completeStage2(user: AuthenticatedUser): Promise<ChallengeSetupStatus> {
    const [setup, profile] = await Promise.all([
      this.setupRepository.findOneBy({ userId: user.id }),
      this.profileRepository.findOneBy({ userId: user.id }),
    ]);

    if (setup?.setupCompletedAt && setup.assignedProgrammeId) {
      return this.toStatus(setup);
    }

    if (!setup || !profile) {
      throw this.incompleteStage2Error();
    }

    const parsed = stage2AnswersSchema.safeParse({
      platforms: setup.platforms,
      postingGoal: setup.postingGoal,
      weeklyCommitment: setup.weeklyCommitment,
      nicheDefined: setup.nicheDefined,
      contentType: setup.contentType,
      followerRange: setup.followerRange,
      instagramConnected: setup.instagramConnected ?? false,
      milestone: setup.milestone ?? "",
    });

    if (!parsed.success) {
      throw this.incompleteStage2Error();
    }

    const programme = this.matcher.match({
      stage1: {
        userType: profile.userType,
        region: profile.region,
        timezone: profile.timezone,
        platforms: profile.platforms,
        experienceLevel: profile.experienceLevel,
        postingFrequency: profile.postingFrequency,
        mainGoal: profile.mainGoal,
        biggestChallenge: profile.biggestChallenge,
      },
      stage2: parsed.data,
    });
    const completedAt = new Date();
    const completion = {
      setupCompletedAt: completedAt,
      assignedProgrammeId: programme.id,
      programmeAssignedAt: completedAt,
    };

    // Completion and the single active assignment are one SQL update, so a
    // failed matcher or write cannot leave a partial completion milestone.
    await this.setupRepository.update({ userId: user.id }, completion);
    Object.assign(setup, completion);

    return this.toStatus(setup);
  }

  // A step is saved on its own so an abandoned session keeps its progress.
  // Partial saves never complete Stage 2 or invoke matching; that only happens
  // through the explicit final submission endpoint.
  async saveStage2Answers(
    user: AuthenticatedUser,
    input: Stage2PartialAnswersInput,
  ): Promise<ChallengeSetupStatus> {
    if (Object.keys(input).length > 0) {
      await this.setupRepository.upsert({ userId: user.id, ...input }, [
        "userId",
      ]);
    }

    const setup = await this.setupRepository.findOneBy({ userId: user.id });

    return this.toStatus(setup);
  }

  // The authored content for the user's assigned programme, for the Welcome
  // Page. Resolved by id from the content mirror — no name is ever hardcoded.
  async getWelcomeContent(user: AuthenticatedUser): Promise<Programme> {
    const setup = await this.setupRepository.findOneBy({ userId: user.id });
    const programme = setup?.assignedProgrammeId
      ? findProgramme(setup.assignedProgrammeId)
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
  async beginProgramme(user: AuthenticatedUser): Promise<ChallengeSetupStatus> {
    const setup = await this.setupRepository.findOneBy({ userId: user.id });

    if (!setup?.assignedProgrammeId) {
      throw new NotFoundException({
        code: "NO_ASSIGNED_PROGRAMME",
        message: "Finish the setup questionnaire before beginning.",
      });
    }

    if (setup.programmeStartedAt) {
      return this.toStatus(setup);
    }

    const profile = await this.profileRepository.findOneBy({
      userId: user.id,
    });
    const timezone = profile?.timezone ?? "UTC";
    const now = new Date();
    const day1 = scheduleDayOne(now, timezone);

    // Conditional write guards the idempotency race: a concurrent second
    // request finds programmeStartedAt already set and updates nothing.
    const result = await this.setupRepository
      .createQueryBuilder()
      .update(ChallengeSetupEntity)
      .set({ programmeStartedAt: now, day1ScheduledFor: day1 })
      .where("userId = :userId", { userId: user.id })
      .andWhere("programmeStartedAt IS NULL")
      .execute();

    if (result.affected === 0) {
      // Lost the race — return whatever the winner committed.
      const winner = await this.setupRepository.findOneBy({ userId: user.id });
      return this.toStatus(winner);
    }

    setup.programmeStartedAt = now;
    setup.day1ScheduledFor = day1;
    return this.toStatus(setup);
  }

  private toStatus(setup: ChallengeSetupEntity | null): ChallengeSetupStatus {
    const programme = setup?.assignedProgrammeId
      ? (findProgramme(setup.assignedProgrammeId) ?? null)
      : null;

    return {
      setupCompleted: Boolean(setup?.setupCompletedAt),
      programmeAssignedAt: setup?.programmeAssignedAt?.toISOString() ?? null,
      programmeStarted: Boolean(setup?.programmeStartedAt),
      day1ScheduledFor: setup?.day1ScheduledFor?.toISOString() ?? null,
      assignedProgramme: programme,
      answers: {
        platforms: setup?.platforms ?? null,
        postingGoal: setup?.postingGoal ?? null,
        weeklyCommitment: setup?.weeklyCommitment ?? null,
        nicheDefined: setup?.nicheDefined ?? null,
        contentType: setup?.contentType ?? null,
        followerRange: setup?.followerRange ?? null,
        instagramConnected: setup?.instagramConnected ?? null,
        milestone: setup?.milestone ?? null,
      },
    };
  }

  private incompleteStage2Error() {
    return new BadRequestException({
      code: "INCOMPLETE_STAGE2",
      message: "Answer every required Stage 2 question before matching.",
    });
  }
}
