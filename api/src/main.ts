import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { AuthService } from "./auth/auth.service";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const webOrigin = process.env.WEB_ORIGIN ?? "http://localhost:3000";
  const authService = app.get(AuthService);
  const express = app.getHttpAdapter().getInstance();

  app.enableCors({
    origin: webOrigin,
    credentials: true,
  });

  express.use("/api/auth", (request, response) => {
    void authService.handleBetterAuthRequest(request, response);
  });

  // Without this, Nest never runs onApplicationShutdown/onModuleDestroy on a
  // process signal — and Railway stops a container with SIGTERM on every
  // deploy. The PostHog observer's queued events and the auth service's
  // teardown both depend on these hooks firing.
  app.enableShutdownHooks();

  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port, "0.0.0.0");
}

void bootstrap();
