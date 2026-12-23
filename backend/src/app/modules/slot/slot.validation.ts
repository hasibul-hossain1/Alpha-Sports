import { z } from "zod";

export const timeSchema = z.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d$/, {
  message: "Use 24-hour HH:MM time, for example 18:30.",
});

const slotFields = {
  name: z.string().trim().min(1).max(255).nullable(),
  startTime: timeSchema,
  endTime: timeSchema,
  price: z.int32().min(0),
};

export const slotParamsSchema = z.object({ slotId: z.uuid() });

export const createSlotSchema = z.strictObject({
  ...slotFields,
  name: slotFields.name.optional(),
});

export const updateSlotSchema = z.strictObject({
  ...slotFields,
  isActive: z.boolean(),
}).partial().refine((fields) => Object.values(fields).some((value) => value !== undefined), {
  message: "Provide at least one field to update.",
});

export const generateSlotsSchema = z.strictObject({
  startTime: timeSchema,
  endTime: timeSchema,
  slotMinutes: z.int().min(15).max(24 * 60),
  price: slotFields.price,
});

export type GenerateSlotsInput = z.infer<typeof generateSlotsSchema>;
export type CreateSlotInput = z.infer<typeof createSlotSchema>;
export type UpdateSlotInput = z.infer<typeof updateSlotSchema>;
