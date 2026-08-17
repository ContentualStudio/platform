import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Patch,
  Post,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { Request, Response } from "express";
import { AuthService } from "../auth/auth.service";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser, SessionGuard } from "../auth/guards/session.guard";
import { parseWithSchema } from "../common/zod-http";
import {
  PRODUCT_ANALYTICS,
  type ProductAnalytics,
} from "../observability/product-analytics.port";
import { productEventTokens } from "../observability/product-events";
import {
  notificationPreferencesSchema,
  profileUpdateSchema,
  stage1PartialAnswersSchema,
  themePreferenceSchema,
} from "./profile.schemas";
import { ProfileService } from "./profile.service";

@Controller("profile")
@UseGuards(SessionGuard)
export class ProfileController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly authService: AuthService,
    @Inject(PRODUCT_ANALYTICS)
    private readonly analytics: ProductAnalytics,
  ) {}

  @Get("me")
  async getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.profileService.getProfile(user);
  }

  @Patch("me")
  async updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
  ) {
    const payload = parseWithSchema(
      profileUpdateSchema,
      body,
      "INVALID_PROFILE_PAYLOAD",
      "The profile details are invalid.",
    );

    return this.profileService.updateProfile(user, payload);
  }

  @Patch("me/notifications")
  async updateNotificationPreferences(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
  ) {
    const payload = parseWithSchema(
      notificationPreferencesSchema,
      body,
      "INVALID_NOTIFICATION_PREFERENCES",
      "The notification preferences are invalid.",
    );

    return this.profileService.updateNotificationPreferences(user, payload);
  }

  @Patch("me/theme")
  async updateThemePreference(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
  ) {
    const payload = parseWithSchema(
      themePreferenceSchema,
      body,
      "INVALID_THEME_PREFERENCE",
      "The theme preference is invalid.",
    );

    return this.profileService.updateThemePreference(user, payload);
  }

  @Post("me/avatar")
  @UseInterceptors(FileInterceptor("file"))
  async uploadAvatar(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile()
    file?: {
      buffer: Buffer;
      mimetype: string;
      originalname: string;
      size: number;
    },
  ) {
    if (!file) {
      throw new BadRequestException("Choose an avatar image to upload.");
    }

    return this.profileService.uploadAvatar(user, file);
  }

  @Delete("me/avatar")
  async removeAvatar(@CurrentUser() user: AuthenticatedUser) {
    return this.profileService.removeAvatar(user);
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

    // Which questions were answered, never the answers: the answers are profile
    // data, while the field names are what shows where people drop out of
    // onboarding. `completed` carries the step that finishes the stage.
    this.analytics.capture({
      identity: { userId: user.id },
      event: productEventTokens.onboardingStage1Saved,
      properties: {
        answered: Object.keys(payload).sort(),
        completed: summary.onboardingCompleted,
      },
    });

    return summary;
  }
}
