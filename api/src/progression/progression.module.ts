import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { ContentEngineModule } from "../content-engine/content-engine.module";
import { ProgrammeEnrolmentModule } from "../programme-enrolment/programme-enrolment.module";
import { ProgressionController } from "./progression.controller";
import { ProgressionService } from "./progression.service";

@Module({
  imports: [AuthModule, ContentEngineModule, ProgrammeEnrolmentModule],
  controllers: [ProgressionController],
  providers: [ProgressionService],
  exports: [ProgressionService],
})
export class ProgressionModule {}
