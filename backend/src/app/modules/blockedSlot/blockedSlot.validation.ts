import { z } from "zod";

// The offset is required so that a Dhaka time is never read as UTC.
const timestamp = z.iso.datetime({ offset: true }).transform((value) => new Date(value));

const periodFields = { startAt: timestamp, endAt: timestamp };

function endsAfterStart(period: { startAt: Date; endAt: Date }): boolean {
  return period.endAt > period.startAt;
}

const endsAfterStartError = { path: ["endAt"], message: "The end must be after the start." };

export const blockedSlotParamsSchema = z.object({ blockedSlotId: z.uuid() });

export const periodSchema = z.object(periodFields).refine(endsAfterStart, endsAfterStartError);

export const createBlockedSlotSchema = z.strictObject({
  ...periodFields,
  reason: z.string().trim().min(1).max(255).nullable().default(null),
  allowOverlap: z.boolean().default(false),
}).refine(endsAfterStart, endsAfterStartError);

export type Period = z.infer<typeof periodSchema>;
export type CreateBlockedSlotInput = z.infer<typeof createBlockedSlotSchema>;
