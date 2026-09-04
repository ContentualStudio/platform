import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ProgrammeContentModule } from "../challenge-setup/programmes/programme-content.module";
import { ProgrammeDayServeEntity } from "./entities/programme-day-serve.entity";
import { ProgrammeEnrolmentEntity } from "./entities/programme-enrolment.entity";
import { ProgrammeDayServeJob } from "./programme-day-serve.job";
import { ProgrammeEnrolmentService } from "./programme-enrolment.service";

@Module({
  imports: [
    ProgrammeContentModule,
    TypeOrmModule.forFeature([
      ProgrammeEnrolmentEntity,
      ProgrammeDayServeEntity,
    ]),
  ],
  providers: [ProgrammeEnrolmentService, ProgrammeDayServeJob],
  exports: [ProgrammeEnrolmentService, ProgrammeDayServeJob],
})
export class ProgrammeEnrolmentModule {}
