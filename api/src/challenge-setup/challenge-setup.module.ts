import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuthModule } from "../auth/auth.module";
import { ContentEngineModule } from "../content-engine/content-engine.module";
import { UserProfileEntity } from "../profile/entities/user-profile.entity";
import { ChallengeSetupController } from "./challenge-setup.controller";
import { ChallengeSetupService } from "./challenge-setup.service";
import { ChallengeSetupEntity } from "./entities/challenge-setup.entity";
import {
  PROGRAMME_AVAILABILITY,
  ProgrammeAvailabilityRepository,
} from "./programmes/programme-availability.repository";
import { ProgrammeMatcher } from "./programmes/programme-matcher";

@Module({
  imports: [
    AuthModule,
    // Programme start is the Content Engine's programme.started source of
    // truth. The module is imported for the emitter and dispatcher rather than
    // reaching into the outbox repository directly.
    ContentEngineModule,
    TypeOrmModule.forFeature([ChallengeSetupEntity, UserProfileEntity]),
  ],
  controllers: [ChallengeSetupController],
  providers: [
    ChallengeSetupService,
    ProgrammeMatcher,
    // Assignment resolves the matched slug against published content before it
    // commits, so the reader is a module-level dependency rather than
    // something the service reaches for.
    {
      provide: PROGRAMME_AVAILABILITY,
      useClass: ProgrammeAvailabilityRepository,
    },
  ],
})
export class ChallengeSetupModule {}
