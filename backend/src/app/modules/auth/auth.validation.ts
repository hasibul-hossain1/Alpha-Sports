import { z } from "zod";

const name = z.string().trim().min(1).max(255);
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(255));

const password = z
  .string()
  .min(1, "Password is required.")
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72, {
    message: "Password must be at most 72 bytes.",
  });

const newPassword = password.refine((value) => [...value].length >= 8, {
  message: "Password must be at least 8 characters.",
});

export const mobileNumberSchema = z
  .string()
  .trim()
  .transform((value) => (/^01[3-9]\d{8}$/.test(value) ? `+88${value}` : value))
  .pipe(z.e164());

const googleCredential = z.string().min(1).max(8192);

export const signUpSchema = z.strictObject({
  name,
  email: emailSchema,
  mobileNumber: mobileNumberSchema,
  password: newPassword,
});

export const signInSchema = z.strictObject({
  email: emailSchema,
  password,
});

export const googleSignInSchema = z.strictObject({
  credential: googleCredential,
  mobileNumber: mobileNumberSchema.optional(),
});

export const googleLinkSchema = z.strictObject({
  credential: googleCredential,
});

const emailToken = z.string().min(1).max(4096);

export const verifyEmailSchema = z.strictObject({ token: emailToken });

export const forgotPasswordSchema = z.strictObject({ email: emailSchema });

export const resetPasswordSchema = z.strictObject({
  token: emailToken,
  password: newPassword,
});

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type GoogleSignInInput = z.infer<typeof googleSignInSchema>;
