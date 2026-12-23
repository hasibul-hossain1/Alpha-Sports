import { and, or } from "@prisma/orm-postgres/orm-client";
import { StatusCodes } from "http-status-codes";
import type { Models } from "../../../prisma/contract.d.js";
import { db } from "../../../prisma/db.js";
import { BookingStatus } from "../../../prisma/enums.js";
import { AppError } from "../../errors/AppError.js";
import { addMinutes, durationInMinutes, minutesAfterOpening } from "../../utils/businessTime.js";
import type { PlainRow } from "../../utils/plainRow.js";
import type { CreateSlotInput, GenerateSlotsInput, UpdateSlotInput } from "./slot.validation.js";

const slotFields = ["id", "name", "startTime", "endTime", "price", "isActive"] as const;
type Slot = PlainRow<Pick<Models.public_Slot, (typeof slotFields)[number]>>;
type ManagedSlot = Slot & { upcomingBookings: number };

// PostgreSQL returns HH:MM:SS. The API reads and writes HH:MM.
function formatSlot<T extends Slot>(slot: T): T {
  return { ...slot, startTime: slot.startTime.slice(0, 5), endTime: slot.endTime.slice(0, 5) };
}

export async function getField() {
  const field = await db.orm.public.Field.select("id", "openTime", "closeTime").first();
  if (!field) {
    throw new AppError(StatusCodes.CONFLICT, "FIELD_NOT_CONFIGURED", "Set up the field before managing slots.");
  }
  return field;
}

type SlotHours = Pick<Slot, "startTime" | "endTime">;
type OpeningHours = { openTime: string; closeTime: string };

export function fitsOpeningHours(slot: SlotHours, field: OpeningHours): boolean {
  const endAfterOpening =
    minutesAfterOpening(slot.startTime, field.openTime) + durationInMinutes(slot.startTime, slot.endTime);
  return endAfterOpening <= durationInMinutes(field.openTime, field.closeTime);
}

function assertWithinOpeningHours(slot: SlotHours, field: OpeningHours): void {
  if (!fitsOpeningHours(slot, field)) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "SLOT_OUTSIDE_OPENING_HOURS",
      `The slot must fit within the opening hours, ${field.openTime.slice(0, 5)} to ${field.closeTime.slice(0, 5)}.`,
    );
  }
}

export async function listSlots(): Promise<Slot[]> {
  const slots = await db.orm.public.Slot
    .where({ isActive: true })
    .select(...slotFields)
    .orderBy([(slot) => slot.startTime.asc(), (slot) => slot.endTime.asc()])
    .all();
  return slots.map(formatSlot);
}

export async function listSlotsForManagement(): Promise<ManagedSlot[]> {
  const now = new Date();
  const slots = await db.orm.public.Slot
    .select(...slotFields)
    .include("bookings", (bookings) => bookings
      .where((booking) => and(
        booking.startAt.gt(now),
        or(
          booking.status.eq(BookingStatus.Confirmed),
          and(
            booking.status.eq(BookingStatus.Pending),
            or(booking.expiresAt.isNull(), booking.expiresAt.gt(now)),
          ),
        ),
      ))
      .count())
    .orderBy([(slot) => slot.startTime.asc(), (slot) => slot.endTime.asc()])
    .all();
  return slots.map(({ bookings, ...slot }) => ({ ...formatSlot(slot), upcomingBookings: bookings }));
}

export async function createSlot(input: CreateSlotInput, createdById: string): Promise<Slot> {
  const field = await getField();
  assertWithinOpeningHours(input, field);

  const slot = await db.orm.public.Slot.select(...slotFields).create({
    fieldId: field.id,
    name: input.name ?? null,
    startTime: input.startTime,
    endTime: input.endTime,
    price: input.price,
    createdById,
  });
  return formatSlot(slot);
}

export async function generateSlots(
  input: GenerateSlotsInput,
  createdById: string,
): Promise<{ slots: Slot[]; skipped: number; unusedMinutes: number }> {
  const { startTime, endTime, slotMinutes, price } = input;
  const field = await getField();
  assertWithinOpeningHours(input, field);

  const totalMinutes = durationInMinutes(startTime, endTime);
  const count = Math.floor(totalMinutes / slotMinutes);
  if (count === 0) {
    throw new AppError(StatusCodes.BAD_REQUEST, "SLOT_TOO_LONG", "No slot of this length fits between these times.");
  }
  const periods = Array.from({ length: count }, (_, index) => ({
    startTime: addMinutes(startTime, index * slotMinutes),
    endTime: addMinutes(startTime, (index + 1) * slotMinutes),
  }));

  return db.transaction(async (tx) => {
    // The lock stops a repeated request from creating every slot twice.
    await tx.orm.public.Field.where({ id: field.id }).select("id").forNoKeyUpdate().first();
    const active = await tx.orm.public.Slot.where({ isActive: true }).select("startTime", "endTime").all();
    const existing = new Set(active.map((slot) => `${slot.startTime.slice(0, 5)}-${slot.endTime.slice(0, 5)}`));
    const missing = periods.filter((period) => !existing.has(`${period.startTime}-${period.endTime}`));

    const slots = missing.length === 0 ? [] : await tx.orm.public.Slot
      .select(...slotFields)
      .createAll(missing.map((period) => ({ ...period, fieldId: field.id, name: null, price, createdById })));
    return {
      slots: slots.map(formatSlot),
      skipped: periods.length - missing.length,
      unusedMinutes: totalMinutes - count * slotMinutes,
    };
  });
}

export async function updateSlot(id: string, input: UpdateSlotInput): Promise<Slot> {
  const { name, startTime, endTime, price, isActive } = input;
  const current = await db.orm.public.Slot.where({ id }).select("startTime", "endTime").first();
  if (!current) {
    throw new AppError(StatusCodes.NOT_FOUND, "SLOT_NOT_FOUND", "Slot not found.");
  }

  // Opening hours may have changed since the slot was last active.
  if (startTime !== undefined || endTime !== undefined || isActive) {
    assertWithinOpeningHours({
      startTime: startTime ?? current.startTime,
      endTime: endTime ?? current.endTime,
    }, await getField());
  }

  const changes: Partial<Omit<Slot, "id">> = {};
  if (name !== undefined) changes.name = name;
  if (startTime !== undefined) changes.startTime = startTime;
  if (endTime !== undefined) changes.endTime = endTime;
  if (price !== undefined) changes.price = price;
  if (isActive !== undefined) changes.isActive = isActive;

  const slot = await db.orm.public.Slot
    .where({ id })
    .select(...slotFields)
    .updateFirst(changes);
  if (!slot) {
    throw new AppError(StatusCodes.NOT_FOUND, "SLOT_NOT_FOUND", "Slot not found.");
  }
  return formatSlot(slot);
}
