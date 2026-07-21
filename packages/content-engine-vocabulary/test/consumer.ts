import {
  contentEngineCatalogue,
  type ContentEngineCatalogue,
  type EventPayload,
} from "@contentual/content-engine-vocabulary";

const catalogue: ContentEngineCatalogue = contentEngineCatalogue;
const payload: EventPayload<"task.completed"> = {
  userId: "user-1",
  programmeId: "programme-1",
  taskId: "task-1",
  contentType: "video",
};

void catalogue.events["task.completed"].schema.parse(payload);
