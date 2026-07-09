import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { EmailModule } from "../email/email.module";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import {
  BetterAuthAccountEntity,
  BetterAuthSessionEntity,
  BetterAuthUserEntity,
  BetterAuthVerificationEntity,
} from "./entities";

@Module({
  imports: [
    EmailModule,
    TypeOrmModule.forFeature([
      BetterAuthAccountEntity,
      BetterAuthSessionEntity,
      BetterAuthUserEntity,
      BetterAuthVerificationEntity,
    ]),
  ],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
