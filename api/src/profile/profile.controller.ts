import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { Request, Response } from "express";
import { AuthService } from "../auth/auth.service";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser, SessionGuard } from "../auth/guards/session.guard";
import { parseWithSchema } from "../common/zod-http";
import { stage1PartialAnswersSchema } from "./profile.schemas";
import { ProfileService } from "./profile.service";

@Controller("profile")
@UseGuards(SessionGuard)
export class ProfileController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly authService: AuthService,
  ) {}

  @Get("me")
  async getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.profileService.getProfile(user);
  }

  @Post("onboarding/stage1")
  async saveStage1(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const payload = parseWithSchema(
      stage1PartialAnswersSchema,
      body,
      "INVALID_STAGE1_PAYLOAD",
      "The onboarding answers are invalid.",
    );

    const summary = await this.profileService.saveStage1Answers(
      user,
      payload,
    );

    // The session's cached cookie was built at the top of this request,
    // before the write above. Refresh it now so any lightweight session
    // readers see the completion state immediately.
    if (summary.onboardingCompleted && !user.onboardingCompleted) {
      await this.authService.refreshSessionCookieCache(request, response);
    }

    return summary;
  }
}
