import {
  findProgramme,
  programmeContent,
} from "./programme-content";
import {
  findProgrammeTask,
  tasksForProgramme,
  tasksForWeek,
} from "./programme-task-content";
import type { ProgrammeContentReader } from "./programme-content.repository";

// Unit and event tests deliberately keep the old deterministic catalogue as a
// fixture. Production modules inject ProgrammeContentRepository instead.
export const staticProgrammeContentReader: ProgrammeContentReader = {
  findProgramme: async (key) => findProgramme(key),
  tasksForProgramme: async (key) => tasksForProgramme(key),
  findProgrammeTask: async (programmeKey, taskKey) =>
    findProgrammeTask(programmeKey, taskKey),
  tasksForWeek: async (programmeKey, weekIndex) =>
    tasksForWeek(programmeKey, weekIndex),
  modulesForProgramme: async () => [],
  lessonsForModule: async () => [],
  contentForProgramme: async (key) => {
    const programme = findProgramme(key);
    return programme
      ? {
          programme,
          modules: [],
          tasks: tasksForProgramme(key),
        }
      : undefined;
  },
};

export { programmeContent };
