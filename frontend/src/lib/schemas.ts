import { z } from "zod";

// Rules that more than one form uses. They match the API, so mistakes show up before anything is sent.
export const mobileNumber = z
  .string()
  .trim()
  .regex(/^(01[3-9]\d{8}|\+[1-9]\d{6,14})$/, "Enter a mobile number, like 01712345678.");

export const timeOfDay = z.string().regex(/^\d{2}:\d{2}$/, "Choose a time.");

// An empty number input gives NaN.
export const taka = z.number("Enter an amount in taka.").int("Use whole taka.").min(0, "Use 0 or more.");
