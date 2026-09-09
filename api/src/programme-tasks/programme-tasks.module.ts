import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { ProgrammeContentModule } from "../challenge-setup/programmes/programme-content.module";
import { ContentEngineModule } from "../content-engine/content-engine.module";
import { GamificationModule } from "../gamification/gamification.module";
import { ProgrammeEnrolmentModule } from "../programme-enrolment/programme-enrolment.module";
import { ProgrammeTaskController } from "./programme-task.controller";
import { ProgrammeTaskService } from "./programme-task.service";
import { UpcomingTasksService } from "./upcoming-tasks.service";

@Module({
  imports: [
    AuthModule,
    ContentEngineModule,
    GamificationModule,
    ProgrammeContentModule,
    ProgrammeEnrolmentModule,
  ],
  controllers: [ProgrammeTaskController],
  providers: [ProgrammeTaskService, UpcomingTasksService],
})
export class ProgrammeTasksModule {}
