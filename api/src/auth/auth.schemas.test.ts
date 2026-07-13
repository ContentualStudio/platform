import * as assert from "node:assert/strict";
import { test } from "node:test";
import { sendEmailCodeSchema, verifyEmailCodeSchema } from "./auth.schemas";

test("sendEmailCodeSchema normalizes email addresses", () => {
  const payload = sendEmailCodeSchema.parse({
    email: "  PERSON@Example.COM ",
  });

  assert.deepEqual(payload, {
    email: "person@example.com",
  });
});

test("verifyEmailCodeSchema accepts exactly six numeric OTP digits", () => {
  assert.deepEqual(
    verifyEmailCodeSchema.parse({
      code: "123456",
      email: "person@example.com",
    }),
    {
      code: "123456",
      email: "person@example.com",
    },
  );

  assert.throws(() =>
    verifyEmailCodeSchema.parse({
      code: "12345",
      email: "person@example.com",
    }),
  );

  assert.throws(() =>
    verifyEmailCodeSchema.parse({
      code: "abcdef",
      email: "person@example.com",
    }),
  );
});
