import type {
  EventName,
  EventPayload,
} from "@contentual/content-engine-vocabulary";

// The envelope every Content Engine consumer sees. `payload` is typed by the
// event name, so a handler that switches on `eventName` narrows to the exact
// shape the vocabulary defines — no consumer restates a payload type.
export interface ContentEvent<Event extends EventName = EventName> {
  readonly id: string;
  readonly eventName: Event;
  readonly userId: string;
  readonly payload: EventPayload<Event>;
}

// The payload did not match its event's schema, or the event ID was unusable.
// Thrown before any SQL runs, so the caller's transaction rolls back with
// nothing written.
export class ContentEventValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContentEventValidationError";
  }
}

// A stable event ID already exists carrying different data. Two distinct facts
// cannot share an identity: silently keeping the first would drop the second
// event entirely, so this is surfaced rather than swallowed.
export class ContentEventCollisionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContentEventCollisionError";
  }
}
