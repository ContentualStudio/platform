import { Controller, Get, NotFoundException, Param, UseGuards } from "@nestjs/common";
import { SessionGuard } from "../auth/guards/session.guard";
import { StudioLessonsService } from "./studio-lessons.service";

@Controller("studio/lessons")
@UseGuards(SessionGuard)
export class StudioLessonsController {
  constructor(private readonly lessonsService: StudioLessonsService) {}

  @Get()
  async list() {
    return this.lessonsService.listLessons();
  }

  @Get(":lessonId")
  async getOne(@Param("lessonId") lessonId: string) {
    const lesson = await this.lessonsService.findLesson(lessonId);

    if (!lesson) {
      throw new NotFoundException({
        code: "LESSON_NOT_FOUND",
        message: "That lesson could not be found.",
      });
    }

    return lesson;
  }
}
