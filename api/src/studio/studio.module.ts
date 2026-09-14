import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { BillingModule } from "../billing/billing.module";
import { StudioLessonsController } from "./studio-lessons.controller";
import { StudioLessonsService } from "./studio-lessons.service";

@Module({
  imports: [AuthModule, BillingModule],
  controllers: [StudioLessonsController],
  providers: [StudioLessonsService],
})
export class StudioModule {}
