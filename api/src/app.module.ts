import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { ConfigModule } from "@nestjs/config";
import awsConfig from "./config/aws.config";
import emailConfig from "./config/email.config";
import { EmailModule } from "./email/email.module";
import { StorageModule } from "./storage/storage.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      load: [awsConfig, emailConfig],
      isGlobal: true,
    }),
    StorageModule,
    EmailModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
