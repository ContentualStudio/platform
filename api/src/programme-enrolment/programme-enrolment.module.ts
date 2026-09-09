import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuthModule } from "../auth/auth.module";
import { ProgrammeContentModule } from "../challenge-setup/programmes/programme-content.module";
import { CurrentProgrammeController } from "./current-programme.controller";
import { CurrentProgrammeService } from "./current-programme.service";
import { ProgrammeDayServeEntity } from "./entities/programme-day-serve.entity";
import { ProgrammeEnrolmentEntity } from "./entities/programme-enrolment.entity";
import { ProgrammeDayServeJob } from "./programme-day-serve.job";
import { ProgrammeEnrolmentService } from "./programme-enrolment.service";

@Module({
  imports: [
    AuthModule,
    ProgrammeContentModule,
    TypeOrmModule.forFeature([
      ProgrammeEnrolmentEntity,
      ProgrammeDayServeEntity,
    ]),
  ],
  controllers: [CurrentProgrammeController],
  providers: [
    ProgrammeEnrolmentService,
    ProgrammeDayServeJob,
    CurrentProgrammeService,
  ],
  exports: [
    ProgrammeEnrolmentService,
    ProgrammeDayServeJob,
    CurrentProgrammeService,
  ],
})
export class ProgrammeEnrolmentModule {}
