import { StatusCodes } from "http-status-codes";
import { AppError } from "../errors/AppError.js";

type Email = { to: string; subject: string; text: string; html: string };

function getConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  return apiKey && from ? { apiKey, from } : null;
}

export function assertEmailConfigured(): void {
  if (!getConfig()) {
    throw new AppError(StatusCodes.SERVICE_UNAVAILABLE, "EMAIL_UNAVAILABLE", "Email is unavailable.");
  }
}

export async function sendEmail(email: Email): Promise<void> {
  const config = getConfig();
  if (!config) {
    throw new Error("RESEND_API_KEY and EMAIL_FROM are not set.");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: config.from, ...email }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    // Resend explains the problem in the body, for example an unverified sender domain.
    throw new Error(`Resend returned ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }
}
