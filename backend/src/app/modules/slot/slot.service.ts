import { and, or } from "@prisma/orm-postgres/orm-client";
import { StatusCodes } from "http-status-codes";
import type { Models } from "../../../prisma/contract.d.js";
import { db } from "../../../prisma/db.js";
import { BookingStatus } from "../../../prisma/enums.js";
import { AppError } from "../../errors/AppError.js";
import type { CreateSlotInput, UpdateSlotInput } from "./slot.validation.js";

const slotFields = ["id", "name", "startTime", "endTime", "price", "isActive"] as const;
type Slot = Pick<Models.public_Slot, (typeof slotFields)[number]>;
type ManagedSlot = Slot & { upcomingBookings: number };

const minutesPerDay = 24 * 60;

function toMinutes(time: string): number {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
}

// PostgreSQL returns HH:MM:SS. The API reads and writes HH:MM.
function formatSlot<T extends Slot>(slot: T): T {
  return { ...slot, startTime: slot.startTime.slice(0, 5), endTime: slot.endTime.slice(0, 5) };
}

// An end at or before its start is on the next day.
function durationInMinutes(startTime: string, endTime: string): number {
  const difference = toMinutes(endTime) - toMinutes(startTime);
  return difference > 0 ? difference : difference + minutesPerDay;
}

async function getField() {
  const field = await db.orm.public.Field.select("id", "openTime", "closeTime").first();
  if (!field) {
    throw new AppError(StatusCodes.CONFLICT, "FIELD_NOT_CONFIGURED", "Set up the field before managing slots.");
  }
  return field;
}

function assertWithinOpeningHours(
  slot: Pick<Slot, "startTime" | "endTime">,
  field: { openTime: string; closeTime: string },
): void {
  const startAfterOpening =
    (toMinutes(slot.startTime) - toMinutes(field.openTime) + minutesPerDay) % minutesPerDay;
  const endAfterOpening = startAfterOpening + durationInMinutes(slot.startTime, slot.endTime);

  if (endAfterOpening > durationInMinutes(field.openTime, field.closeTime)) {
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
