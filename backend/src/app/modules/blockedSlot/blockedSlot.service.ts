import { and } from "@prisma/orm-postgres/orm-client";
import { StatusCodes } from "http-status-codes";
import type { Models } from "../../../prisma/contract.d.js";
import { db } from "../../../prisma/db.js";
import { BookingStatus } from "../../../prisma/enums.js";
import { AppError } from "../../errors/AppError.js";
import { bookingFields, withCurrentStatus, type Booking } from "../booking/booking.service.js";
import { getField } from "../slot/slot.service.js";
import type { CreateBlockedSlotInput, Period } from "./blockedSlot.validation.js";

const blockedSlotFields = ["id", "startAt", "endAt", "reason", "createdAt"] as const;
type BlockedSlot = Pick<Models.public_BlockedSlot, (typeof blockedSlotFields)[number]>;

async function findActiveBookings(
  client: Pick<typeof db, "orm">,
  fieldId: string,
  { startAt, endAt }: Period,
): Promise<Booking[]> {
  const bookings = await client.orm.public.Booking
    .where((booking) => and(
      booking.fieldId.eq(fieldId),
      booking.status.in([BookingStatus.Pending, BookingStatus.Confirmed]),
      booking.startAt.lt(endAt),
      booking.endAt.gt(startAt),
    ))
    .select(...bookingFields)
    .orderBy((booking) => booking.startAt.asc())
    .all();
  return bookings.filter((booking) => withCurrentStatus(booking).status !== BookingStatus.Expired);
}

export async function listBlockedSlots(): Promise<BlockedSlot[]> {
  return db.orm.public.BlockedSlot
    .where((block) => block.endAt.gt(new Date()))
    .select(...blockedSlotFields)
    .orderBy((block) => block.startAt.asc())
    .all();
}

export async function listOverlappingBookings(period: Period): Promise<Booking[]> {
  return findActiveBookings(db, (await getField()).id, period);
}

export async function createBlockedSlot(
  input: CreateBlockedSlotInput,
): Promise<{ blockedSlot: BlockedSlot; overlappingBookings: Booking[] }> {
  const { startAt, endAt, reason, allowOverlap } = input;
  if (endAt <= new Date()) {
    throw new AppError(StatusCodes.BAD_REQUEST, "PERIOD_IN_PAST", "Choose a time that has not passed.");
  }

  const { id: fieldId } = await getField();
  return db.transaction(async (tx) => {
    // Creating a booking takes the same lock, so neither can miss the other.
    await tx.orm.public.Field.where({ id: fieldId }).select("id").forNoKeyUpdate().first();

    const overlappingBookings = await findActiveBookings(tx, fieldId, { startAt, endAt });
    if (overlappingBookings.length > 0 && !allowOverlap) {
      throw new AppError(
        StatusCodes.CONFLICT,
        "BLOCK_OVERLAPS_BOOKINGS",
        `This time has ${overlappingBookings.length} active booking(s). Review them, then allow the overlap to continue.`,
      );
    }

    const blockedSlot = await tx.orm.public.BlockedSlot
      .select(...blockedSlotFields)
      .create({ fieldId, startAt, endAt, reason });
    return { blockedSlot, overlappingBookings };
  });
}

export async function deleteBlockedSlot(id: string): Promise<void> {
  const blockedSlot = await db.orm.public.BlockedSlot.where({ id }).select("id").deleteFirst();
  if (!blockedSlot) {
    throw new AppError(StatusCodes.NOT_FOUND, "BLOCKED_SLOT_NOT_FOUND", "Blocked time not found.");
  }
}
