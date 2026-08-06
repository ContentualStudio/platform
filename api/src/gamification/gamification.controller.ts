import { Controller, Logger, Post, UseGuards } from "@nestjs/common";
import { DataSource } from "typeorm";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser, SessionGuard } from "../auth/guards/session.guard";
import { localDateFor } from "../common/timezone";
import { ContentEventBatch, dispatchAfterCommit } from "../content-engine/event-batch";
import { ContentEventDispatcher } from "../content-engine/event-dispatcher";
import { UserProfileEntity } from "../profile/entities/user-profile.entity";
import { GamificationService } from "./gamification.service";

// The eager streak-break sweep, triggered by its own caller rather than a
// scheduler — nothing in this repo schedules anything yet. A cross-user
// scheduled sweep (calling recordStreakBreaks for every active streak) is the
// natural follow-up once one exists; this endpoint exercises the same
// service method for the caller's own streak in the meantime.
@Controller("gamification")
@UseGuards(SessionGuard)
export class GamificationController {
  private readonly logger = new Logger(GamificationController.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly gamification: GamificationService,
    private readonly eventDispatcher: ContentEventDispatcher,
  ) {}

  @Post("streak-sweep")
  async sweep(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<{ broke: boolean }> {
    const batch = new ContentEventBatch();

    await this.dataSource.transaction(async (manager) => {
      const profile = await manager.findOneBy(UserProfileEntity, {
        userId: user.id,
      });
      const asOfLocalDate = localDateFor(new Date(), profile?.timezone ?? "UTC");

      await this.gamification.recordStreakBreaks(manager, batch, {
        userId: user.id,
        asOfLocalDate,
      });
    });

    await dispatchAfterCommit(this.eventDispatcher, this.logger, batch.eventIds);

    return { broke: batch.eventIds.length > 0 };
  }
}
