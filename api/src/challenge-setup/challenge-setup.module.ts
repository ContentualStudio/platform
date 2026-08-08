import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuthModule } from "../auth/auth.module";
import { ContentEngineModule } from "../content-engine/content-engine.module";
import { UserProfileEntity } from "../profile/entities/user-profile.entity";
import { ChallengeSetupController } from "./challenge-setup.controller";
import { ChallengeSetupService } from "./challenge-setup.service";
import { ChallengeSetupEntity } from "./entities/challenge-setup.entity";
import { ProgrammeMatcher } from "./programmes/programme-matcher";
import { ProgrammeContentModule } from "./programmes/programme-content.module";

@Module({
  imports: [
    AuthModule,
    ProgrammeContentModule,
    // Programme start is the Content Engine's programme.started source of
    // truth. The module is imported for the emitter and dispatcher rather than
    // reaching into the outbox repository directly.
    ContentEngineModule,
    TypeOrmModule.forFeature([ChallengeSetupEntity, UserProfileEntity]),
  ],
  controllers: [ChallengeSetupController],
  providers: [ChallengeSetupService, ProgrammeMatcher],
})
export class ChallengeSetupModule {}
