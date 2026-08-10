import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { z } from "zod";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthenticatedUser, SessionGuard } from "../auth/guards/session.guard";
import { parseWithSchema } from "../common/zod-http";
import { InstagramService } from "./instagram.service";

const credentialSchema = z
  .object({ credential: z.string().trim().min(1) })
  .strict();

// Internal harness, not Meta OAuth. The real callback replaces `credential`
// with a stored access token and swaps the INSTAGRAM_GRAPH binding in
// instagram.module.ts for one that calls the real Graph API; nothing in this
// controller changes.
@Controller("instagram")
@UseGuards(SessionGuard)
export class InstagramController {
  constructor(private readonly instagram: InstagramService) {}

  @Post("connect")
  async connect(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
  ) {
    const { credential } = parseWithSchema(
      credentialSchema,
      body,
      "INVALID_INSTAGRAM_CREDENTIAL",
      "Provide an Instagram handle.",
    );

    return this.instagram.connect(user, credential);
  }

  @Post("disconnect")
  async disconnect(@CurrentUser() user: AuthenticatedUser) {
    return this.instagram.disconnect(user);
  }

  @Post("follower-sync")
  async followerSync(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
  ) {
    const { credential } = parseWithSchema(
      credentialSchema,
      body,
      "INVALID_INSTAGRAM_CREDENTIAL",
      "Provide an Instagram handle.",
    );

    return this.instagram.syncFollowers(user, credential);
  }

  @Get("analytics/snapshot")
  async getAnalyticsSnapshot(@CurrentUser() user: AuthenticatedUser) {
    return this.instagram.getAnalyticsSnapshot(user);
  }
}
