import { z } from "zod";

const sportFields = {
  name: z.string().trim().min(1).max(255),
  iconUrl: z.string().trim().pipe(z.url({ protocol: /^https?$/ }).max(255)).nullable(),
  sortOrder: z.int32(),
};

export const sportParamsSchema = z.object({ sportId: z.uuid() });

export const createSportSchema = z.strictObject({
  name: sportFields.name,
  iconUrl: sportFields.iconUrl.optional(),
  sortOrder: sportFields.sortOrder.optional(),
});

export const updateSportSchema = z.strictObject({
  ...sportFields,
  isActive: z.boolean(),
}).partial().refine((fields) => Object.values(fields).some((value) => value !== undefined), {
  message: "Provide at least one field to update.",
});

export type CreateSportInput = z.infer<typeof createSportSchema>;
export type UpdateSportInput = z.infer<typeof updateSportSchema>;
