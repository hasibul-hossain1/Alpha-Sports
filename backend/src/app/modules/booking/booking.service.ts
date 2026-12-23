import { and, or } from "@prisma/orm-postgres/orm-client";
import { StatusCodes } from "http-status-codes";
import type { Models } from "../../../prisma/contract.d.js";
import { db } from "../../../prisma/db.js";
import { BookingStatus, UserRole } from "../../../prisma/enums.js";
import { AppError } from "../../errors/AppError.js";
import { dayMs, getBusinessDay, getDhakaDate, getSlotPeriod } from "../../utils/businessTime.js";
import { hasSqlState } from "../../utils/hasSqlState.js";
import type { PlainRow } from "../../utils/plainRow.js";
import type { AuthUser } from "../auth/auth.service.js";
import { getCancellationFee } from "../payment/paymentRules.js";
import { findPriceRule } from "../pricingRule/pricing.js";
import { previewPrices } from "../pricingRule/pricingRule.service.js";
import { getField } from "../slot/slot.service.js";
import type { CancelBookingInput, CreateBookingInput, ManageBookingsInput } from "./booking.validation.js";

const customerBookingDays = 7;
const pendingLifetimeMs = 10 * 60 * 1000;
const customerCancelNoticeMs = dayMs;
const myBookingsLimit = 50;

export const bookingFields = [
  "id",
  "slotId",
  "sportId",
  "userId",
  "createdById",
  "customerName",
  "customerPhone",
  "startAt",
  "endAt",
  "totalAmount",
  "cancellationFee",
  "status",
  "expiresAt",
  "createdAt",
] as const;
export type Booking = PlainRow<Pick<Models.public_Booking, (typeof bookingFields)[number]>>;
type ListedBooking = Booking & { sport: { name: string } | null };

type AvailableSlot = {
  slotId: string;
  name: string | null;
  startAt: Date;
  endAt: Date;
  price: number;
  isAvailable: boolean;
};

export function isStaff(user: AuthUser): boolean {
  return user.role !== UserRole.Player;
}

function hasExpired(booking: Pick<Booking, "status" | "expiresAt">, now: Date): boolean {
  return booking.status === BookingStatus.Pending && booking.expiresAt !== null && booking.expiresAt <= now;
}

// A pending booking stops counting when it expires, even before the job updates its row.
export function withCurrentStatus<T extends Booking>(booking: T): T {
  return hasExpired(booking, new Date()) ? { ...booking, status: BookingStatus.Expired } : booking;
}

export function getPendingExpiry(): Date {
  return new Date(Date.now() + pendingLifetimeMs);
}

function getLastBookableDate(now: Date): string {
  return getDhakaDate(new Date(now.getTime() + customerBookingDays * dayMs));
}

export async function getAvailability(date: string): Promise<{ lastBookableDate: string; slots: AvailableSlot[] }> {
  const field = await getField();
  const day = getBusinessDay(date, field.openTime);
  const now = new Date();

  const [slots, bookings, blocks] = await Promise.all([
    previewPrices(date),
    db.orm.public.Booking
      .where((booking) => and(
        booking.fieldId.eq(field.id),
        booking.status.in([BookingStatus.Pending, BookingStatus.Confirmed]),
        booking.startAt.lt(day.endAt),
        booking.endAt.gt(day.startAt),
      ))
      .select("startAt", "endAt", "status", "expiresAt")
      .all(),
    db.orm.public.BlockedSlot
      .where((block) => and(
        block.fieldId.eq(field.id),
        block.startAt.lt(day.endAt),
        block.endAt.gt(day.startAt),
      ))
      .select("startAt", "endAt")
      .all(),
  ]);
  const unavailable = [...bookings.filter((booking) => !hasExpired(booking, now)), ...blocks];

  return {
    lastBookableDate: getLastBookableDate(now),
    slots: slots.map((slot) => {
      const { startAt, endAt } = getSlotPeriod(date, slot, field.openTime);
      return {
        slotId: slot.slotId,
        name: slot.name,
        startAt,
        endAt,
        price: slot.price,
        isAvailable: startAt > now &&
          !unavailable.some((period) => period.startAt < endAt && period.endAt > startAt),
      };
    }),
  };
}

export async function createBooking(input: CreateBookingInput, user: AuthUser): Promise<Booking> {
  const { date, slotId, sportId, customer } = input;
  if (!isStaff(user) && date > getLastBookableDate(new Date())) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      "BOOKING_TOO_FAR_AHEAD",
      `Bookings open ${customerBookingDays} days ahead.`,
    );
  }

  const { id: fieldId } = await getField();
  try {
    return await db.transaction(async (tx) => {
      const { Field, Slot, Sport, Booking, BlockedSlot, PricingRule } = tx.orm.public;

      // Blocked time has no database constraint, so everything that takes field time locks this row first.
      const field = await Field.where({ id: fieldId }).select("openTime").forNoKeyUpdate().first();
      const slot = await Slot.where({ id: slotId, isActive: true }).select("startTime", "endTime", "price").first();
      if (!field || !slot) {
        throw new AppError(StatusCodes.NOT_FOUND, "SLOT_NOT_FOUND", "Slot not found.");
      }
      const sport = await Sport.where({ id: sportId, isActive: true, deletedAt: null }).select("id").first();
      if (!sport) {
        throw new AppError(StatusCodes.NOT_FOUND, "SPORT_NOT_FOUND", "Sport not found.");
      }

      const now = new Date();
      const { startAt, endAt } = getSlotPeriod(date, slot, field.openTime);
      if (startAt <= now) {
        throw new AppError(StatusCodes.BAD_REQUEST, "SLOT_IN_PAST", "Choose a slot that has not started.");
      }

      // The overlap constraint counts pending bookings until their status changes.
      await Booking
        .where((booking) => and(
          booking.fieldId.eq(fieldId),
          booking.status.eq(BookingStatus.Pending),
          booking.expiresAt.lte(now),
          booking.startAt.lt(endAt),
          booking.endAt.gt(startAt),
        ))
        .updateAll({ status: BookingStatus.Expired });

      const block = await BlockedSlot
        .where((blocked) => and(
          blocked.fieldId.eq(fieldId),
          blocked.startAt.lt(endAt),
          blocked.endAt.gt(startAt),
        ))
        .select("id")
        .first();
      if (block) {
        throw new AppError(StatusCodes.CONFLICT, "SLOT_BLOCKED", "The field is closed at this time.");
      }

      const rules = await PricingRule
        .where({ isActive: true })
        .select("slotId", "startDate", "endDate", "daysOfWeek", "price", "priority", "isActive")
        .all();

      // Staff who enter a customer are booking for someone without an account.
      const forWalkIn = isStaff(user) && customer !== undefined;
      return Booking.select(...bookingFields).create({
        fieldId,
        slotId,
        sportId,
        userId: forWalkIn ? null : user.id,
        createdById: user.id,
        customerName: customer?.name ?? user.name,
        customerPhone: customer?.phone ?? user.mobileNumber,
        startAt,
        endAt,
        totalAmount: findPriceRule(rules, slotId, date)?.price ?? slot.price,
        status: forWalkIn ? BookingStatus.Confirmed : BookingStatus.Pending,
        expiresAt: forWalkIn ? null : getPendingExpiry(),
      });
    });
  } catch (error) {
    // booking_no_overlap rejected the row.
    if (hasSqlState(error, "23P01")) {
      throw new AppError(StatusCodes.CONFLICT, "SLOT_ALREADY_BOOKED", "This slot is already booked.");
    }
    throw error;
  }
}

export async function listMyBookings(userId: string): Promise<ListedBooking[]> {
  const bookings = await db.orm.public.Booking
    .where({ userId })
    .select(...bookingFields)
    .include("sport", (sport) => sport.select("name"))
    .orderBy((booking) => booking.startAt.desc())
    .limit(myBookingsLimit)
    .all();
  return bookings.map(withCurrentStatus);
}

export async function listBookingsForManagement(input: ManageBookingsInput): Promise<ListedBooking[]> {
  const { openTime } = await getField();
  const day = getBusinessDay(input.date ?? getDhakaDate(new Date()), openTime);
  const bookings = await db.orm.public.Booking
    .where((booking) => and(booking.startAt.gte(day.startAt), booking.startAt.lt(day.endAt)))
    .select(...bookingFields)
    .include("sport", (sport) => sport.select("name"))
    .orderBy((booking) => booking.startAt.asc())
    .all();
  return bookings
    .map(withCurrentStatus)
    .filter((booking) => input.status === undefined || booking.status === input.status);
}

async function getBooking(id: string): Promise<Booking> {
  const booking = await db.orm.public.Booking.where({ id }).select(...bookingFields).first();
  if (!booking) {
    throw new AppError(StatusCodes.NOT_FOUND, "BOOKING_NOT_FOUND", "Booking not found.");
  }
  return withCurrentStatus(booking);
}

async function changeStatus(
  booking: Booking,
  from: BookingStatus[],
  to: BookingStatus,
  cancellationFee: number | null = null,
): Promise<Booking> {
  const now = new Date();
  // Checking the status in the update stops two requests from both changing the booking.
  const updated = from.includes(booking.status)
    ? await db.orm.public.Booking
      .where((row) => and(
        row.id.eq(booking.id),
        row.status.in(from),
        or(row.status.neq(BookingStatus.Pending), row.expiresAt.isNull(), row.expiresAt.gt(now)),
      ))
      .select(...bookingFields)
      .updateFirst({ status: to, expiresAt: null, cancellationFee })
    : null;
  if (!updated) {
    const { status } = await getBooking(booking.id);
    throw new AppError(
      StatusCodes.CONFLICT,
      "INVALID_BOOKING_STATUS",
      `A booking that is ${status} cannot become ${to}.`,
    );
  }
  return updated;
}

export async function confirmBooking(id: string): Promise<Booking> {
  return changeStatus(await getBooking(id), [BookingStatus.Pending], BookingStatus.Confirmed);
}

export async function completeBooking(id: string): Promise<Booking> {
  const booking = await getBooking(id);
  if (booking.status === BookingStatus.Confirmed && booking.endAt > new Date()) {
    throw new AppError(StatusCodes.CONFLICT, "BOOKING_NOT_FINISHED", "Complete the booking after the game ends.");
  }
  return changeStatus(booking, [BookingStatus.Confirmed], BookingStatus.Completed);
}

export async function cancelBooking(id: string, input: CancelBookingInput, user: AuthUser): Promise<Booking> {
  const booking = await getBooking(id);
  const inTime = booking.startAt.getTime() - Date.now() >= customerCancelNoticeMs;
  if (!isStaff(user)) {
    if (booking.userId !== user.id) {
      throw new AppError(StatusCodes.NOT_FOUND, "BOOKING_NOT_FOUND", "Booking not found.");
    }
    if (!inTime) {
      throw new AppError(
        StatusCodes.CONFLICT,
        "CANCELLATION_CLOSED",
        "Bookings can be cancelled until 24 hours before they start. Contact the turf for help.",
      );
    }
  }
  const cancelledFor = isStaff(user) && !input.requestedByCustomer ? "turf" : "customer";
  return changeStatus(
    booking,
    [BookingStatus.Pending, BookingStatus.Confirmed],
    BookingStatus.Cancelled,
    getCancellationFee(booking.totalAmount, cancelledFor, inTime),
  );
}

export async function expireStaleBookings(): Promise<void> {
  await db.orm.public.Booking
    .where((booking) => and(
      booking.status.eq(BookingStatus.Pending),
      booking.expiresAt.lte(new Date()),
    ))
    .updateAll({ status: BookingStatus.Expired });
}
