import "../database/data-source";
import { Pool } from "pg";
import databaseConfig from "../config/database.config";
import billingConfig from "../config/billing.config";
import { generateReferralCode } from "../billing/billing.repository";

/**
 * The manual support action the admin section will one day expose: grant or
 * remove founding-creator status for one user, by email.
 *
 *   yarn workspace @contentual/api billing:founding -- --email creator@example.com --grant
 *   yarn workspace @contentual/api billing:founding -- --email creator@example.com --unflag
 *
 * Granting takes a cohort seat when one is free and warns when none is —
 * the flag is still set, because a human chose to; the cap guards purchases,
 * not decisions. Unflagging does not hand a seat back: a seat once claimed
 * stays counted, which errs on the side of never exceeding the cap.
 */

interface QueryResult {
  rowCount: number | null;
  rows: Record<string, unknown>[];
}

export interface SqlExecutor {
  query(statement: string, parameters?: unknown[]): Promise<QueryResult>;
}

export type FoundingStatusResult =
  | { status: "not_found"; email: string }
  | {
      status: "granted" | "unflagged" | "unchanged";
      email: string;
      userId: string;
      seatClaimed: boolean;
      cohortFull: boolean;
    };

export async function setFoundingStatus(
  database: SqlExecutor,
  inputEmail: string,
  founding: boolean,
  cohortCap: number,
): Promise<FoundingStatusResult> {
  const email = inputEmail.trim().toLowerCase();

  await database.query("BEGIN");

  try {
    const user = await database.query(
      'SELECT "id" FROM "user" WHERE "email" = $1 FOR UPDATE',
      [email],
    );
    const userId = user.rows[0]?.id;

    if (typeof userId !== "string") {
      await database.query("ROLLBACK");
      return { status: "not_found", email };
    }

    await database.query(
      `INSERT INTO "billing_account" ("userId", "referralCode")
       VALUES ($1, $2)
       ON CONFLICT ("userId") DO NOTHING`,
      [userId, generateReferralCode()],
    );

    const current = await database.query(
      'SELECT "isFoundingCreator" FROM "billing_account" WHERE "userId" = $1 FOR UPDATE',
      [userId],
    );
    const alreadyFounding = current.rows[0]?.isFoundingCreator === true;

    if (alreadyFounding === founding) {
      await database.query("COMMIT");
      return {
        status: "unchanged",
        email,
        userId,
        seatClaimed: false,
        cohortFull: false,
      };
    }

    let seatClaimed = false;
    let cohortFull = false;

    if (founding) {
      const seat = await database.query(
        `UPDATE "founding_cohort"
            SET "claimed" = "claimed" + 1, "updatedAt" = now()
          WHERE "id" = 1 AND "claimed" < $1
          RETURNING "claimed"`,
        [cohortCap],
      );
      seatClaimed = (seat.rowCount ?? 0) > 0;
      cohortFull = !seatClaimed;

      await database.query(
        `UPDATE "billing_account"
            SET "isFoundingCreator" = true,
                "foundingGrantedAt" = COALESCE("foundingGrantedAt", now()),
                "updatedAt" = now()
          WHERE "userId" = $1`,
        [userId],
      );
    } else {
      await database.query(
        `UPDATE "billing_account"
            SET "isFoundingCreator" = false,
                "foundingLockedAmount" = NULL,
                "foundingLockedCurrency" = NULL,
                "foundingGrantedAt" = NULL,
                "updatedAt" = now()
          WHERE "userId" = $1`,
        [userId],
      );
    }

    await database.query("COMMIT");

    return {
      status: founding ? "granted" : "unflagged",
      email,
      userId,
      seatClaimed,
      cohortFull,
    };
  } catch (error) {
    await database.query("ROLLBACK").catch(() => undefined);
    throw error;
  }
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const emailIndex = argv.indexOf("--email");
  const email = emailIndex === -1 ? undefined : argv[emailIndex + 1];
  const grant = argv.includes("--grant");
  const unflag = argv.includes("--unflag");

  if (!email || grant === unflag) {
    console.error(
      "Usage: billing:founding -- --email <address> (--grant | --unflag)",
    );
    process.exitCode = 1;
    return;
  }

  const { database } = databaseConfig();
  const pool = new Pool({
    connectionString: database.url,
    ssl: database.ssl ? { rejectUnauthorized: false } : false,
  });
  const client = await pool.connect();

  try {
    const result = await setFoundingStatus(
      client,
      email,
      grant,
      billingConfig().billing.offers.founding.cohortCap,
    );
    console.log(JSON.stringify(result, null, 2));

    if (result.status === "granted" && result.cohortFull) {
      console.warn(
        "The founding cohort is full; the flag was set without a seat. Raise BILLING_FOUNDING_COHORT_CAP if that was intended.",
      );
    }
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
