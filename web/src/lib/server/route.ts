import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { captureServerError } from "../telemetry/server";
import { isNamedFailure, sharedFailureCodes } from "./result";

interface RouteHandlerDefinition<Input, Data> {
  /** Names the route in error reports, e.g. `health`. */
  readonly name: string;
  /** The shared Zod schema for the request body, from `src/schemas/`. */
  readonly input?: ZodType<Input>;
  /** The message returned when the route fails unexpectedly. */
  readonly failureMessage: string;
  readonly handler: (input: Input, request: Request) => Promise<Data> | Data;
}

/**
 * Wraps a Route Handler so every one behaves the same way.
 *
 * The Server Action contract (`defineServerAction`) expressed over HTTP: the same
 * shared Zod schemas, the same `{ code, message }` failure body the api already
 * returns and the web client already parses, and the same rule that an
 * unanticipated throw is reported rather than swallowed.
 *
 * Status codes follow that split — 400 for input the caller got wrong, 500 for a
 * bug here — so a caller can tell "you asked wrongly" from "we broke" without
 * reading the body.
 */
export function defineRouteHandler<Data, Input = void>(
  definition: RouteHandlerDefinition<Input, Data>,
): (request: Request) => Promise<NextResponse> {
  return async (request: Request) => {
    let parsed = undefined as Input;

    if (definition.input) {
      // A body that is absent or not JSON is the caller's mistake, and is
      // answered as one rather than throwing out of the handler.
      const body = await request.json().catch(() => undefined);
      const result = definition.input.safeParse(body);

      if (!result.success) {
        return NextResponse.json(
          {
            code: sharedFailureCodes.invalidInput,
            message: definition.failureMessage,
          },
          { status: 400 },
        );
      }

      parsed = result.data;
    }

    try {
      return NextResponse.json(await definition.handler(parsed, request));
    } catch (error) {
      if (isNamedFailure(error)) {
        return NextResponse.json(
          { code: error.code, message: error.message },
          { status: 400 },
        );
      }

      captureServerError(error, {
        operation: definition.name,
        source: "route",
      });

      // The thrown value never reaches the response: it can carry an upstream
      // body or a stack, and a 500 body is the least controlled place either
      // could end up.
      return NextResponse.json(
        {
          code: sharedFailureCodes.unexpected,
          message: definition.failureMessage,
        },
        { status: 500 },
      );
    }
  };
}
