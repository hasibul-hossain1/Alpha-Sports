import { and, or } from "@prisma/orm-postgres/orm-client";
import { StatusCodes } from "http-status-codes";
import type { Models } from "../../../prisma/contract.d.js";
import { db } from "../../../prisma/db.js";
import { BookingStatus, UserRole } from "../../../prisma/enums.js";
import { AppError } from "../../errors/AppError.js";
import { dayMs, getBusinessDay, getDateRange, getDhakaDate, getSlotPeriod } from "../../utils/businessTime.js";
import { hasSqlState } from "../../utils/hasSqlState.js";
import { getLikePattern } from "../../utils/listQuery.js";
import type { PlainRow } from "../../utils/plainRow.js";
import type { AuthUser } from "../auth/auth.service.js";
import { getBalance, getCancellationFee, type Balance } from "../payment/paymentRules.js";
import { findPriceRule } from "../pricingRule/pricing.js";
import { previewPrices } from "../pricingRule/pricingRule.service.js";
import { getField } from "../slot/slot.service.js";
import { getPendingExpiry } from "./bookingRules.js";
import type { CancelBookingInput, CreateBookingInput, ListBookingsInput } from "./booking.validation.js";

const customerBookingDays = 7;
const customerCancelNoticeMs = dayMs;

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
type ListedBooking = Booking & { sport: { name: string } | null; balance: Balance };
type BookingPage = { bookings: ListedBooking[]; page: number; pageSize: number; total: number };
type BookingDetails = ListedBooking & {
  slot: { name: string | null } | null;
  createdBy: { name: string } | null;
};

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Period = { startAt: Date; endAt: Date };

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

// The overlap constraint counts pending bookings until their status changes.
async function expireOverdueHolds(tx: Transaction, { startAt, endAt }: Period, now: Date): Promise<void> {
  await tx.orm.public.Booking
    .where((booking) => and(
      booking.status.eq(BookingStatus.Pending),
      booking.expiresAt.lte(now),
      booking.startAt.lt(endAt),
      booking.endAt.gt(startAt),
    ))
    .updateAll({ status: BookingStatus.Expired });
}

async function isTimeBlocked(tx: Transaction, { startAt, endAt }: Period): Promise<boolean> {
  const block = await tx.orm.public.BlockedSlot
    .where((blocked) => and(blocked.startAt.lt(endAt), blocked.endAt.gt(startAt)))
    .select("id")
    .first();
  return block !== null;
}

// Gives an expired booking its time back when nobody else has taken it. The caller must have locked the field.
export async function reopenExpiredBooking(tx: Transaction, booking: Booking): Promise<Booking> {
  const now = new Date();
  if (booking.status !== BookingStatus.Expired || booking.startAt <= now || await isTimeBlocked(tx, booking)) {
    return booking;
  }

  await expireOverdueHolds(tx, booking, now);
  const taken = await tx.orm.public.Booking
    .where((other) => and(
      other.status.in([BookingStatus.Pending, BookingStatus.Confirmed]),
      other.startAt.lt(booking.endAt),
      other.endAt.gt(booking.startAt),
    ))
    .select("id")
    .first();
  if (taken) {
    return booking;
  }

  const reopened = await tx.orm.public.Booking
    .where({ id: booking.id })
    .select(...bookingFields)
    .updateFirst({ status: BookingStatus.Pending, expiresAt: getPendingExpiry(now) });
  return reopened ?? booking;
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
      const { Field, Slot, Sport, Booking, PricingRule } = tx.orm.public;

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

      await expireOverdueHolds(tx, { startAt, endAt }, now);
      if (await isTimeBlocked(tx, { startAt, endAt })) {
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

type PaymentRows = Parameters<typeof getBalance>[1];

function addBalance<Row extends Booking & { payments: PaymentRows }>(
  { payments, ...row }: Row,
): Omit<Row, "payments"> & { balance: Balance } {
  const booking = { ...row, ...withCurrentStatus(row) };
  return { ...booking, balance: getBalance(booking, payments) };
}

// Lists one customer's bookings when userId is given, and every booking otherwise.
export async function listBookings(input: ListBookingsInput, userId?: string): Promise<BookingPage> {
  const { search, status, sort, page, pageSize } = input;
  const now = new Date();
  const { startAt, endAt } = getDateRange(input, (await getField()).openTime);

  let bookings = db.orm.public.Booking.where((booking) => booking.id.isNotNull());
  if (userId) bookings = bookings.where({ userId });
  if (startAt) bookings = bookings.where((booking) => booking.startAt.gte(startAt));
  if (endAt) bookings = bookings.where((booking) => booking.startAt.lt(endAt));
  if (search) {
    const pattern = getLikePattern(search);
    bookings = bookings.where((booking) => or(
      booking.customerName.ilike(pattern),
      booking.customerPhone.ilike(pattern),
    ));
  }
  // A hold that has run out counts as expired, even before the job updates its row.
  if (status === BookingStatus.Expired) {
    bookings = bookings.where((booking) => or(
      booking.status.eq(status),
      and(booking.status.eq(BookingStatus.Pending), booking.expiresAt.lte(now)),
    ));
  } else if (status === BookingStatus.Pending) {
    bookings = bookings.where((booking) => and(
      booking.status.eq(status),
      or(booking.expiresAt.isNull(), booking.expiresAt.gt(now)),
    ));
  } else if (status) {
    bookings = bookings.where({ status });
  }

  const [rows, { total }] = await Promise.all([
    bookings
      .select(...bookingFields)
      .include("sport", (sport) => sport.select("name"))
      .include("payments", (payments) => payments.select("type", "status", "amount"))
      .orderBy([
        (booking) => (sort.descending ? booking[sort.field].desc() : booking[sort.field].asc()),
        (booking) => booking.id.asc(),
      ])
      .limit(pageSize)
      .offset((page - 1) * pageSize)
      .all(),
    bookings.aggregate((aggregate) => ({ total: aggregate.count() })),
  ]);
  return { bookings: rows.map(addBalance), page, pageSize, total };
}

export async function getBookingDetails(id: string, user: AuthUser): Promise<BookingDetails> {
  const booking = await db.orm.public.Booking
    .where({ id })
    .select(...bookingFields)
    .include("sport", (sport) => sport.select("name"))
    .include("slot", (slot) => slot.select("name"))
    .include("createdBy", (creator) => creator.select("name"))
    .include("payments", (payments) => payments.select("type", "status", "amount"))
    .first();
  if (!booking || (!isStaff(user) && booking.userId !== user.id)) {
    throw new AppError(StatusCodes.NOT_FOUND, "BOOKING_NOT_FOUND", "Booking not found.");
  }
  return addBalance(booking);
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
  const payments = await db.orm.public.Payment.where({ bookingId: id }).select("type", "status", "amount").all();
  const { paid, refunded } = getBalance(booking, payments);
  const cancelledFor = isStaff(user) && !input.requestedByCustomer ? "turf" : "customer";
  // The turf can only keep money that it has, so cancelling an unpaid hold costs nothing.
  const fee = Math.min(getCancellationFee(booking.totalAmount, cancelledFor, inTime), paid - refunded);
  return changeStatus(booking, [BookingStatus.Pending, BookingStatus.Confirmed], BookingStatus.Cancelled, fee);
}

export async function expireStaleBookings(): Promise<void> {
  await db.orm.public.Booking
    .where((booking) => and(
      booking.status.eq(BookingStatus.Pending),
      booking.expiresAt.lte(new Date()),
    ))
    .updateAll({ status: BookingStatus.Expired });
}
