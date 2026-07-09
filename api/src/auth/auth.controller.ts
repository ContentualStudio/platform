import {
  BadRequestException,
  Body,
  Controller,
  Get,
  InternalServerErrorException,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from "@nestjs/common";
import { Request, Response } from "express";
import { parseWithSchema } from "../common/zod-http";
import { AuthService } from "./auth.service";
import { sendEmailCodeSchema, verifyEmailCodeSchema } from "./auth.schemas";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get("google")
  async startGoogleSignIn(@Req() request: Request, @Res() response: Response) {
    await this.authService.startGoogleSignIn(request, response);
  }

  @Get("complete")
  async completeSignIn(@Req() request: Request, @Res() response: Response) {
    await this.authService.completeSignIn(request, response);
  }

  @Post("sign-out")
  async signOut(@Req() request: Request, @Res() response: Response) {
    try {
      await this.authService.signOut(request, response);
    } catch (error) {
      throw this.toHttpException(error, "AUTH_SIGN_OUT_FAILED");
    }
  }

  @Post("email/send-code")
  async sendEmailCode(@Body() body: unknown) {
    const payload = parseWithSchema(
      sendEmailCodeSchema,
      body,
      "INVALID_AUTH_PAYLOAD",
      "The auth request payload is invalid.",
    );

    try {
      return await this.authService.sendEmailCode(payload);
    } catch (error) {
      throw this.toHttpException(error, "AUTH_SEND_CODE_FAILED");
    }
  }

  @Post("email/verify-code")
  async verifyEmailCode(
    @Body() body: unknown,
    @Req() request: Request,
    @Res() response: Response,
  ) {
    const payload = parseWithSchema(
      verifyEmailCodeSchema,
      body,
      "INVALID_AUTH_PAYLOAD",
      "The auth request payload is invalid.",
    );

    try {
      await this.authService.verifyEmailCode(payload, request, response);
    } catch (error) {
      throw this.toHttpException(error, "AUTH_VERIFY_CODE_FAILED");
    }
  }

  private toHttpException(error: unknown, fallbackCode: string) {
    if (
      error instanceof BadRequestException ||
      error instanceof UnauthorizedException ||
      error instanceof InternalServerErrorException
    ) {
      return error;
    }

    const maybeError = error as {
      body?: { code?: string; message?: string };
      code?: string;
      message?: string;
      status?: number;
      statusCode?: number;
    };
    const status = maybeError.status ?? maybeError.statusCode;
    const code = maybeError.body?.code ?? maybeError.code ?? fallbackCode;
    const message =
      maybeError.body?.message ??
      maybeError.message ??
      "Authentication request failed.";

    if (status === 400) {
      return new BadRequestException({ code, message });
    }

    if (status === 401 || status === 403) {
      return new UnauthorizedException({ code, message });
    }

    return new InternalServerErrorException({ code, message });
  }
}
