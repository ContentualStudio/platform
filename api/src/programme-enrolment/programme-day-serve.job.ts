import { Injectable } from "@nestjs/common";
import type { SweepJob } from "../scheduling/sweep-job.port";
import { ProgrammeEnrolmentService } from "./programme-enrolment.service";

/**
 * Serves each enrolled user the task for their current programme day at
 * roughly 7am local time. Registered on the shared daily-local sweep so it
 * shares claim/lease/idempotency with every other morning job.
 *
 * Notifications that accompany a served day live in the Notifications module;
 * this job only advances enrolment state and the serve ledger.
 */
const SCOPE_SQL = `
  EXISTS (
    SELECT 1 FROM "programme_enrolment" e
     WHERE e."userId" = p."userId"
       AND e."status" = 'active'
  )
`;

@Injectable()
export class ProgrammeDayServeJob implements SweepJob {
  readonly name = "programme.day-serve";
  readonly scopeSql = SCOPE_SQL;

  constructor(private readonly enrolments: ProgrammeEnrolmentService) {}

  async run(userId: string, localDate: string): Promise<"succeeded" | "skipped"> {
    return this.enrolments.serveLocalMorning(userId, localDate);
  }
}
