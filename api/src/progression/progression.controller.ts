import { Controller, Post, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser, SessionGuard } from "../auth/guards/session.guard";
import { ProgressionService } from "./progression.service";

@Controller("programmes")
@UseGuards(SessionGuard)
export class ProgressionController {
  constructor(private readonly progression: ProgressionService) {}

  // Idempotent, mirroring POST /challenge-setup/begin: safe to call more than
  // once.
  @Post("complete")
  async complete(@CurrentUser() user: AuthenticatedUser) {
    return this.progression.completeProgramme(user);
  }
}
