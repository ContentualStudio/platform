import { serverApiGet } from "@/lib/api-client";
import {
  programmeHistorySchema,
  type ProgrammeHistory,
} from "@/schemas/programme-history.schema";

/**
 * The signed-in user's programme history.
 *
 * Throws rather than returning an empty history on failure: empty is a real
 * answer here ("you haven't started one yet"), so an outage must not render
 * as it. The page's RetryBoundary turns the throw into error-and-retry.
 */
export async function getProgrammeHistoryServer(): Promise<ProgrammeHistory> {
  const history = await serverApiGet("/programmes/history", programmeHistorySchema);

  if (!history) {
    throw new Error("Programme history is unavailable");
  }

  return history;
}
