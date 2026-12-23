import { StatusCodes } from "http-status-codes";
import { AppError } from "../../errors/AppError.js";
import { getFrontendUrl } from "../../utils/getFrontendUrl.js";
import { assertEmailConfigured, sendEmail } from "../../utils/sendEmail.js";

function getPageLink(page: string, token: string): string {
  const base = getFrontendUrl();
  if (!base) {
    throw new AppError(StatusCodes.SERVICE_UNAVAILABLE, "EMAIL_UNAVAILABLE", "Email is unavailable.");
  }
  const link = new URL(page, base);
  link.searchParams.set("token", token);
  return link.href;
}

export function assertAuthEmailsAvailable(): void {
  assertEmailConfigured();
  getPageLink("/", "");
}

export async function sendVerificationEmail(to: string, token: string): Promise<void> {
  const link = getPageLink("/verify-email", token);
  await sendEmail({
    to,
    subject: "Verify your Alpha Sports email",
    text: `Open this link to verify your email address:\n${link}\n\nThe link works for 24 hours. If you did not create this account, ignore this email.`,
    html: `<p>Verify your email address for Alpha Sports.</p><p><a href="${link}">Verify email</a></p><p>The link works for 24 hours. If you did not create this account, ignore this email.</p>`,
  });
}

export async function sendPasswordResetEmail(to: string, token: string): Promise<void> {
  const link = getPageLink("/reset-password", token);
  await sendEmail({
    to,
    subject: "Reset your Alpha Sports password",
    text: `Open this link to choose a new password:\n${link}\n\nThe link works once, for 30 minutes. If you did not ask for this, ignore this email.`,
    html: `<p>Choose a new password for your Alpha Sports account.</p><p><a href="${link}">Reset password</a></p><p>The link works once, for 30 minutes. If you did not ask for this, ignore this email.</p>`,
  });
}
