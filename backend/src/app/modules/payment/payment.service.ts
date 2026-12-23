import { and } from "@prisma/orm-postgres/orm-client";
import { StatusCodes } from "http-status-codes";
import type { Models } from "../../../prisma/contract.d.js";
import { db } from "../../../prisma/db.js";
import { BookingStatus, PaymentMethod, PaymentStatus, PaymentType } from "../../../prisma/enums.js";
import { AppError } from "../../errors/AppError.js";
import { hasSqlState } from "../../utils/hasSqlState.js";
import type { AuthUser } from "../auth/auth.service.js";
import {
  bookingFields,
  getPendingExpiry,
  isStaff,
  withCurrentStatus,
  type Booking,
} from "../booking/booking.service.js";
import { advanceAmount, getBalance, type Balance } from "./paymentRules.js";
import {
  sendMoneyProviders,
  type RecordPaymentInput,
  type RefundPaymentInput,
  type SubmitPaymentInput,
  type VerifyPaymentInput,
} from "./payment.validation.js";

const paymentFields = [
  "id",
  "bookingId",
  "receivedById",
  "amount",
  "method",
  "paymentProvider",
  "type",
  "transactionId",
  "status",
  "createdAt",
] as const;
type Payment = Pick<Models.public_Payment, (typeof paymentFields)[number]>;
type NewPayment = Omit<Payment, "id" | "createdAt">;
type PaymentResult = { payment: Payment; bookingStatus: BookingStatus; balance: Balance };
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type SendMoneyProvider = (typeof sendMoneyProviders)[number];

function getAccountNumber(provider: SendMoneyProvider): string | undefined {
  const number = provider === "bKash" ? process.env.BKASH_NUMBER : process.env.NAGAD_NUMBER;
  return number?.trim() || undefined;
}

export function getPaymentInfo(): {
  advanceAmount: number;
  accounts: { provider: SendMoneyProvider; number: string }[];
} {
  return {
    advanceAmount,
    accounts: sendMoneyProviders.flatMap((provider) => {
      const number = getAccountNumber(provider);
      return number ? [{ provider, number }] : [];
    }),
  };
}

function bookingNotFound() {
  return new AppError(StatusCodes.NOT_FOUND, "BOOKING_NOT_FOUND", "Booking not found.");
}

function paymentAlreadyReviewed() {
  return new AppError(StatusCodes.CONFLICT, "PAYMENT_ALREADY_REVIEWED", "This payment has already been reviewed.");
}

// Every change to a booking's payments locks the booking first, so totals cannot change midway.
async function lockBooking(tx: Transaction, id: string): Promise<{ booking: Booking; payments: Payment[] }> {
  const booking = await tx.orm.public.Booking
    .where({ id })
    .select(...bookingFields)
    .forNoKeyUpdate()
    .first();
  if (!booking) {
    throw bookingNotFound();
  }
  const payments = await tx.orm.public.Payment.where({ bookingId: id }).select(...paymentFields).all();
  return { booking: withCurrentStatus(booking), payments };
}

function assertCanPay(booking: Booking, amount: number, dueLeft: number): void {
  if (booking.status === BookingStatus.Cancelled || booking.status === BookingStatus.Expired) {
    throw new AppError(StatusCodes.CONFLICT, "BOOKING_CLOSED", `This booking is ${booking.status}.`);
  }
  if (amount > dueLeft) {
    throw new AppError(StatusCodes.BAD_REQUEST, "AMOUNT_TOO_HIGH", `The amount due is ${dueLeft} taka.`);
  }
}

function getIncomingType(booking: Booking): PaymentType {
  return booking.status === BookingStatus.Pending ? PaymentType.Advance : PaymentType.Due;
}

async function insertPayment(tx: Transaction, payment: NewPayment): Promise<Payment> {
  if (payment.transactionId !== null) {
    // A rejected entry must not stop the real sender from using the ID.
    await tx.orm.public.Payment
      .where({ transactionId: payment.transactionId, status: PaymentStatus.Failed })
      .updateAll({ transactionId: null });
  }
  return tx.orm.public.Payment.select(...paymentFields).create(payment);
}

async function runPaymentTransaction<Result>(work: (tx: Transaction) => Promise<Result>): Promise<Result> {
  try {
    return await db.transaction(work);
  } catch (error) {
    if (hasSqlState(error, "23505")) {
      throw new AppError(StatusCodes.CONFLICT, "TRANSACTION_ID_USED", "This transaction ID has already been used.");
    }
    throw error;
  }
}

// Confirms a pending booking once its advance is paid. Otherwise gives the customer time to pay the rest.
async function settleBooking(tx: Transaction, booking: Booking, payments: Payment[]): Promise<Booking> {
  if (booking.status !== BookingStatus.Pending) {
    return booking;
  }
  const { paid, advanceRequired } = getBalance(booking, payments);
  const isAwaitingReview = payments.some((payment) => payment.status === PaymentStatus.Pending);
  const updated = await tx.orm.public.Booking
    .where({ id: booking.id })
    .select(...bookingFields)
    .updateFirst(paid >= advanceRequired
      ? { status: BookingStatus.Confirmed, expiresAt: null }
      : { expiresAt: isAwaitingReview ? null : getPendingExpiry() });
  if (!updated) {
    throw bookingNotFound();
  }
  return updated;
}

function toResult(payment: Payment, booking: Booking, payments: Payment[]): PaymentResult {
  return { payment, bookingStatus: booking.status, balance: getBalance(booking, payments) };
}

export async function submitPayment(input: SubmitPaymentInput, userId: string): Promise<PaymentResult> {
  if (!getAccountNumber(input.paymentProvider)) {
    throw new AppError(StatusCodes.BAD_REQUEST, "PROVIDER_UNAVAILABLE", `${input.paymentProvider} is not available.`);
  }

  return runPaymentTransaction(async (tx) => {
    const { booking, payments } = await lockBooking(tx, input.bookingId);
    if (booking.userId !== userId) {
      throw bookingNotFound();
    }
    const balance = getBalance(booking, payments);
    assertCanPay(booking, input.amount, balance.dueLeft);
    if (payments.some((payment) => payment.status === PaymentStatus.Pending)) {
      throw new AppError(StatusCodes.CONFLICT, "PAYMENT_UNDER_REVIEW", "Your last payment is still being checked.");
    }
    const advanceLeft = balance.advanceRequired - balance.paid;
    if (booking.status === BookingStatus.Pending && input.amount < advanceLeft) {
      throw new AppError(StatusCodes.BAD_REQUEST, "ADVANCE_TOO_LOW", `Pay at least ${advanceLeft} taka to book.`);
    }

    const payment = await insertPayment(tx, {
      bookingId: booking.id,
      receivedById: null,
      amount: input.amount,
      method: PaymentMethod.OnlinePayment,
      paymentProvider: input.paymentProvider,
      type: getIncomingType(booking),
      transactionId: input.transactionId,
      status: PaymentStatus.Pending,
    });
    const allPayments = [...payments, payment];
    return toResult(payment, await settleBooking(tx, booking, allPayments), allPayments);
  });
}

export async function recordPayment(input: RecordPaymentInput, receivedById: string): Promise<PaymentResult> {
  return runPaymentTransaction(async (tx) => {
    const { booking, payments } = await lockBooking(tx, input.bookingId);
    assertCanPay(booking, input.amount, getBalance(booking, payments).dueLeft);

    const isCash = input.method === PaymentMethod.Cash;
    const payment = await insertPayment(tx, {
      bookingId: booking.id,
      receivedById,
      amount: input.amount,
      method: input.method,
      paymentProvider: isCash ? null : input.paymentProvider,
      type: getIncomingType(booking),
      transactionId: isCash ? null : input.transactionId,
      status: PaymentStatus.Paid,
    });
    const allPayments = [...payments, payment];
    return toResult(payment, await settleBooking(tx, booking, allPayments), allPayments);
  });
}

async function reviewPayment(
  id: string,
  changes: { status: PaymentStatus; receivedById: string; amount?: number },
): Promise<PaymentResult> {
  return db.transaction(async (tx) => {
    const found = await tx.orm.public.Payment.where({ id }).select("bookingId").first();
    if (!found) {
      throw new AppError(StatusCodes.NOT_FOUND, "PAYMENT_NOT_FOUND", "Payment not found.");
    }
    const { booking, payments } = await lockBooking(tx, found.bookingId);
    const payment = await tx.orm.public.Payment
      .where({ id, status: PaymentStatus.Pending })
      .select(...paymentFields)
      .updateFirst(changes);
    if (!payment) {
      throw paymentAlreadyReviewed();
    }
    const allPayments = payments.map((other) => (other.id === id ? payment : other));
    return toResult(payment, await settleBooking(tx, booking, allPayments), allPayments);
  });
}

export async function verifyPayment(
  id: string,
  input: VerifyPaymentInput,
  receivedById: string,
): Promise<PaymentResult> {
  return reviewPayment(id, {
    status: PaymentStatus.Paid,
    receivedById,
    ...(input.amount === undefined ? {} : { amount: input.amount }),
  });
}

export async function rejectPayment(id: string, reviewedById: string): Promise<PaymentResult> {
  return reviewPayment(id, { status: PaymentStatus.Failed, receivedById: reviewedById });
}

export async function refundPayment(input: RefundPaymentInput, refundedById: string): Promise<PaymentResult> {
  return runPaymentTransaction(async (tx) => {
    const { booking, payments } = await lockBooking(tx, input.bookingId);
    const { refundable } = getBalance(booking, payments);
    const amount = input.amount ?? refundable;
    if (refundable === 0 || amount > refundable) {
      throw new AppError(StatusCodes.CONFLICT, "REFUND_TOO_HIGH", `The refundable amount is ${refundable} taka.`);
    }

    const isCash = input.method === PaymentMethod.Cash;
    const payment = await insertPayment(tx, {
      bookingId: booking.id,
      receivedById: refundedById,
      amount,
      method: input.method,
      paymentProvider: isCash ? null : input.paymentProvider,
      type: PaymentType.Refund,
      transactionId: isCash ? null : input.transactionId,
      status: PaymentStatus.Paid,
    });
    return toResult(payment, booking, [...payments, payment]);
  });
}

export async function getBookingPayments(
  bookingId: string,
  user: AuthUser,
): Promise<{ balance: Balance; payments: Payment[] }> {
  const booking = await db.orm.public.Booking.where({ id: bookingId }).select(...bookingFields).first();
  if (!booking || (!isStaff(user) && booking.userId !== user.id)) {
    throw bookingNotFound();
  }
  const payments = await db.orm.public.Payment
    .where({ bookingId })
    .select(...paymentFields)
    .orderBy((payment) => payment.createdAt.asc())
    .all();
  return { balance: getBalance(withCurrentStatus(booking), payments), payments };
}

export async function listPendingPayments(): Promise<(Payment & { booking: Booking })[]> {
  return db.orm.public.Payment
    .where({ status: PaymentStatus.Pending })
    .select(...paymentFields)
    .include("booking", (booking) => booking.select(...bookingFields))
    .orderBy((payment) => payment.createdAt.asc())
    .all();
}

export async function listRefundsDue(): Promise<(Booking & { balance: Balance })[]> {
  const bookings = await db.orm.public.Booking
    .where((booking) => and(
      booking.status.in([BookingStatus.Cancelled, BookingStatus.Expired]),
      booking.payments.some((payment) => payment.status.eq(PaymentStatus.Paid)),
    ))
    .select(...bookingFields)
    .include("payments", (payments) => payments.select("type", "status", "amount"))
    .orderBy((booking) => booking.startAt.asc())
    .all();
  return bookings
    .map(({ payments, ...booking }) => ({ ...booking, balance: getBalance(booking, payments) }))
    .filter(({ balance }) => balance.refundable > 0);
}
