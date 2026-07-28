import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { ContentEngineModule } from "../content-engine/content-engine.module";
import { GamificationModule } from "../gamification/gamification.module";
import { ProgrammeTaskController } from "./programme-task.controller";
import { ProgrammeTaskService } from "./programme-task.service";

@Module({
  imports: [AuthModule, ContentEngineModule, GamificationModule],
  controllers: [ProgrammeTaskController],
  providers: [ProgrammeTaskService],
})
export class ProgrammeTasksModule {}
