import { Controller, Get, Post, UseGuards } from "@nestjs/common";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser, SessionGuard } from "../auth/guards/session.guard";
import { EligibleProgrammesService } from "./eligible-programmes.service";
import { ProgressionService } from "./progression.service";

@Controller("programmes")
@UseGuards(SessionGuard)
export class ProgressionController {
  constructor(
    private readonly progression: ProgressionService,
    private readonly eligible: EligibleProgrammesService,
  ) {}

  // Every programme the caller may start. Reads only — appearing in this list
  // is an offer, never an enrolment.
  @Get("eligible")
  async listEligible(@CurrentUser() user: AuthenticatedUser) {
    return this.eligible.listForUser(user);
  }

  // Clears the newly-unlocked treatment. Separate from the read so opening the
  // list is not a write, and so a prefetch cannot silently mark unlocks seen.
  @Post("eligible/seen")
  async markEligibleSeen(@CurrentUser() user: AuthenticatedUser) {
    await this.eligible.markSeen(user);
    return { seen: true };
  }

  // Idempotent, mirroring POST /challenge-setup/begin: safe to call more than
  // once.
  @Post("complete")
  async complete(@CurrentUser() user: AuthenticatedUser) {
    return this.progression.completeProgramme(user);
  }
}
