import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser, SessionGuard } from "../auth/guards/session.guard";
import { tasksForProgramme } from "../challenge-setup/programmes/programme-task-content";
import { ProgrammeTaskService } from "./programme-task.service";

@Controller("programme-tasks")
@UseGuards(SessionGuard)
export class ProgrammeTaskController {
  constructor(private readonly taskService: ProgrammeTaskService) {}

  // Aids manual verification; not otherwise depended on by a write path.
  @Get()
  list(@Query("programmeId") programmeId?: string) {
    if (!programmeId) {
      throw new NotFoundException({
        code: "MISSING_PROGRAMME_ID",
        message: "Provide a programmeId query parameter.",
      });
    }

    return tasksForProgramme(programmeId);
  }

  @Post(":taskId/complete")
  async complete(
    @CurrentUser() user: AuthenticatedUser,
    @Param("taskId") taskId: string,
  ) {
    return this.taskService.completeTask(user, taskId);
  }

  @Post(":taskId/skip")
  async skip(
    @CurrentUser() user: AuthenticatedUser,
    @Param("taskId") taskId: string,
  ) {
    return this.taskService.skipTask(user, taskId);
  }
}
