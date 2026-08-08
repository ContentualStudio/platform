import {
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser, SessionGuard } from "../auth/guards/session.guard";
import { ProgrammeTaskService } from "./programme-task.service";

@Controller("programme-tasks")
@UseGuards(SessionGuard)
export class ProgrammeTaskController {
  constructor(private readonly taskService: ProgrammeTaskService) {}

  @Get()
  async list(@CurrentUser() user: AuthenticatedUser) {
    return this.taskService.listTasks(user);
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
