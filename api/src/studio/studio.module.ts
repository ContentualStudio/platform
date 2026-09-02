import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { StudioLessonsController } from "./studio-lessons.controller";
import { StudioLessonsService } from "./studio-lessons.service";

@Module({
  imports: [AuthModule],
  controllers: [StudioLessonsController],
  providers: [StudioLessonsService],
})
export class StudioModule {}
