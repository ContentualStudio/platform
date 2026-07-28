import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { ContentEngineModule } from "../content-engine/content-engine.module";
import { INSTAGRAM_GRAPH } from "./instagram-graph.port";
import { InstagramController } from "./instagram.controller";
import { InstagramService } from "./instagram.service";
import { StubInstagramGraph } from "./stub-instagram-graph";

@Module({
  imports: [AuthModule, ContentEngineModule],
  controllers: [InstagramController],
  providers: [
    InstagramService,
    StubInstagramGraph,
    { provide: INSTAGRAM_GRAPH, useExisting: StubInstagramGraph },
  ],
  exports: [InstagramService],
})
export class InstagramModule {}
