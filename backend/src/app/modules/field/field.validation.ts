import { z } from "zod";
import { timeSchema } from "../slot/slot.validation.js";

export const updateFieldSchema = z.strictObject({
  name: z.string().trim().min(1).max(255),
  size: z.string().trim().min(1).max(255).nullable(),
  openTime: timeSchema,
  closeTime: timeSchema,
}).partial().refine((fields) => Object.values(fields).some((value) => value !== undefined), {
  message: "Provide at least one field to update.",
});

export type UpdateFieldInput = z.infer<typeof updateFieldSchema>;
