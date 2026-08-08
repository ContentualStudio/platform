import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import {
  PROGRAMME_CONTENT_READER,
  ProgrammeContentRepository,
} from "./programme-content.repository";

@Module({
  imports: [DatabaseModule],
  providers: [
    ProgrammeContentRepository,
    {
      provide: PROGRAMME_CONTENT_READER,
      useExisting: ProgrammeContentRepository,
    },
  ],
  exports: [PROGRAMME_CONTENT_READER, ProgrammeContentRepository],
})
export class ProgrammeContentModule {}
