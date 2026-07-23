import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { ConfigModule } from "@nestjs/config";
import awsConfig from "./config/aws.config";
import authConfig from "./config/auth.config";
import databaseConfig from "./config/database.config";
import emailConfig from "./config/email.config";
import { AuthModule } from "./auth/auth.module";
import { ChallengeSetupModule } from "./challenge-setup/challenge-setup.module";
import { ContentEngineModule } from "./content-engine/content-engine.module";
import { DatabaseModule } from "./database/database.module";
import { EmailModule } from "./email/email.module";
import { ProfileModule } from "./profile/profile.module";
import { StorageModule } from "./storage/storage.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: [".env.local", ".env"],
      load: [awsConfig, authConfig, databaseConfig, emailConfig],
      isGlobal: true,
    }),
    DatabaseModule,
    AuthModule,
    ProfileModule,
    ChallengeSetupModule,
    ContentEngineModule,
    StorageModule,
    EmailModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
