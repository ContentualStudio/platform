import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import { z } from "zod";
import { parseWithSchema } from "../common/zod-http";
import {
  ProgrammeMatchingAdminGuard,
} from "./programme-matching-admin.guard";
import { ProgrammeMatchingAdminService } from "./programme-matching-admin.service";

const rematchBodySchema = z.object({
  attemptId: z.string().trim().min(1).max(200),
  reason: z.string().trim().min(1).max(1000),
});

@Controller("admin/programme-matching")
@UseGuards(ProgrammeMatchingAdminGuard)
export class ProgrammeMatchingAdminController {
  constructor(private readonly service: ProgrammeMatchingAdminService) {}

  @Post("users/:userId/rematch")
  async rematch(
    @Param("userId") userId: string,
    @Body() body: unknown,
    @Headers("x-operator-actor") actorHeader?: string,
  ) {
    const actor = actorHeader?.trim();

    if (!actor) {
      throw new BadRequestException({
        code: "INVALID_REMATCH_REQUEST",
        message: "x-operator-actor is required.",
      });
    }

    const input = parseWithSchema(
      rematchBodySchema,
      body,
      "INVALID_REMATCH_REQUEST",
      "attemptId and reason are required.",
    );

    return this.service.rematch({
      userId: userId.trim(),
      actor,
      reason: input.reason,
      attemptId: input.attemptId,
    });
  }
}
