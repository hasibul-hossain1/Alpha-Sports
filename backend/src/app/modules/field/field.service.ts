import { StatusCodes } from "http-status-codes";
import type { Models } from "../../../prisma/contract.d.js";
import { db } from "../../../prisma/db.js";
import { AppError } from "../../errors/AppError.js";
import type { PlainRow } from "../../utils/plainRow.js";
import { fitsOpeningHours, getField } from "../slot/slot.service.js";
import type { UpdateFieldInput } from "./field.validation.js";

const fieldFields = ["name", "size", "openTime", "closeTime"] as const;
type FieldSettings = PlainRow<Pick<Models.public_Field, (typeof fieldFields)[number]>>;

function formatField(field: FieldSettings): FieldSettings {
  return { ...field, openTime: field.openTime.slice(0, 5), closeTime: field.closeTime.slice(0, 5) };
}

function fieldNotConfigured() {
  return new AppError(StatusCodes.NOT_FOUND, "FIELD_NOT_CONFIGURED", "The field has not been set up.");
}

export async function getFieldSettings(): Promise<FieldSettings> {
  const field = await db.orm.public.Field.select(...fieldFields).first();
  if (!field) {
    throw fieldNotConfigured();
  }
  return formatField(field);
}

export async function updateFieldSettings(input: UpdateFieldInput): Promise<FieldSettings> {
  const { id } = await getField();
  return db.transaction(async (tx) => {
    const current = await tx.orm.public.Field.where({ id }).select(...fieldFields).forNoKeyUpdate().first();
    if (!current) {
      throw fieldNotConfigured();
    }
    const field: FieldSettings = {
      name: input.name ?? current.name,
      size: input.size === undefined ? current.size : input.size,
      openTime: input.openTime ?? current.openTime,
      closeTime: input.closeTime ?? current.closeTime,
    };

    // Booking dates are worked out from the opening time, so every active slot must fit the new hours.
    if (input.openTime !== undefined || input.closeTime !== undefined) {
      const slots = await tx.orm.public.Slot
        .where({ isActive: true })
        .select("startTime", "endTime")
        .orderBy((slot) => slot.startTime.asc())
        .all();
      const outside = slots
        .filter((slot) => !fitsOpeningHours(slot, field))
        .map((slot) => `${slot.startTime.slice(0, 5)}-${slot.endTime.slice(0, 5)}`);
      if (outside.length > 0) {
        throw new AppError(
          StatusCodes.CONFLICT,
          "SLOTS_OUTSIDE_OPENING_HOURS",
          `Change or deactivate these slots first: ${outside.join(", ")}.`,
        );
      }
    }

    const updated = await tx.orm.public.Field.where({ id }).select(...fieldFields).updateFirst(field);
    if (!updated) {
      throw fieldNotConfigured();
    }
    return formatField(updated);
  });
}
