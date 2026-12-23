import { z } from "zod";

const businessDate = z.iso.date();

const daysOfWeek = z.array(z.int().min(0).max(6)).transform((days) => {
  const unique = [...new Set(days)].sort();
  // An empty list means every day.
  return unique.length === 7 ? [] : unique;
});

const ruleFields = {
  name: z.string().trim().min(1).max(255),
  slotId: z.uuid().nullable(),
  startDate: businessDate.nullable(),
  endDate: businessDate.nullable(),
  daysOfWeek,
  price: z.int32().min(0),
};

export const pricingRuleParamsSchema = z.object({ pricingRuleId: z.uuid() });

export const createPricingRuleSchema = z.strictObject({
  name: ruleFields.name,
  // Required so that a missing slot cannot silently price every slot.
  slotId: ruleFields.slotId,
  startDate: ruleFields.startDate.default(null),
  endDate: ruleFields.endDate.default(null),
  daysOfWeek: ruleFields.daysOfWeek.default([]),
  price: ruleFields.price,
});

export const updatePricingRuleSchema = z.strictObject({
  ...ruleFields,
  isActive: z.boolean(),
}).partial().refine((fields) => Object.values(fields).some((value) => value !== undefined), {
  message: "Provide at least one field to update.",
});

export const pricePreviewSchema = z.object({ date: businessDate });

export type CreatePricingRuleInput = z.infer<typeof createPricingRuleSchema>;
export type UpdatePricingRuleInput = z.infer<typeof updatePricingRuleSchema>;
