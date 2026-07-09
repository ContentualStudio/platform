import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { Request } from "express";
import { sessionRequiredError } from "../guards/session.guard";

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<Request>();

    if (!request.user) {
      throw sessionRequiredError();
    }

    return request.user;
  },
);
