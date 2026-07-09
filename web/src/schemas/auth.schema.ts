import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Please enter a valid email address.");

export const authCodeSchema = z
  .string()
  .regex(/^\d{6}$/, "Enter the 6-digit code from your email.");

export const sendCodeRequestSchema = z.object({
  email: emailSchema,
});

export const verifyCodeRequestSchema = z.object({
  code: authCodeSchema,
  email: emailSchema,
});

export const authResponseSchema = z
  .object({
    redirectTo: z.string().min(1).optional(),
  })
  .passthrough();

export const authErrorResponseSchema = z
  .object({
    code: z.string().optional(),
    message: z.string().optional(),
  })
  .passthrough();

export type SendCodeRequest = z.infer<typeof sendCodeRequestSchema>;
export type VerifyCodeRequest = z.infer<typeof verifyCodeRequestSchema>;
export type AuthResponse = z.infer<typeof authResponseSchema>;
