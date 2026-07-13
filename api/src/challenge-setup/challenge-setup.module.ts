import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuthModule } from "../auth/auth.module";
import { UserProfileEntity } from "../profile/entities/user-profile.entity";
import { ChallengeSetupController } from "./challenge-setup.controller";
import { ChallengeSetupService } from "./challenge-setup.service";
import { ChallengeSetupEntity } from "./entities/challenge-setup.entity";
import { ProgrammeMatcher } from "./programmes/programme-matcher";

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([ChallengeSetupEntity, UserProfileEntity]),
  ],
  controllers: [ChallengeSetupController],
  providers: [ChallengeSetupService, ProgrammeMatcher],
})
export class ChallengeSetupModule {}
