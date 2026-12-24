import { z } from "zod";

// The same rules as the API, so mistakes show up before anything is sent.
const email = z.email("Enter an email address, like rafi@example.com.");

export const mobileNumber = z
  .string()
  .trim()
  .regex(/^(01[3-9]\d{8}|\+[1-9]\d{6,14})$/, "Enter a mobile number, like 01712345678.");

const newPassword = z
  .string()
  .min(8, "Use at least 8 characters.")
  .refine((value) => new TextEncoder().encode(value).length <= 72, "Use a shorter password.");

export const signInSchema = z.object({ email, password: z.string().min(1, "Enter your password.") });

export const signUpSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(255),
  email,
  mobileNumber,
  password: newPassword,
});

export const mobileNumberSchema = z.object({ mobileNumber });
export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z.object({ password: newPassword });

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
