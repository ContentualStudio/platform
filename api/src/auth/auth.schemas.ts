import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email();

export const otpCodeSchema = z.string().regex(/^\d{6}$/);

export const sendEmailCodeSchema = z.object({
  email: emailSchema,
});

export const verifyEmailCodeSchema = z.object({
  code: otpCodeSchema,
  email: emailSchema,
});

export type SendEmailCodeInput = z.infer<typeof sendEmailCodeSchema>;
export type VerifyEmailCodeInput = z.infer<typeof verifyEmailCodeSchema>;
