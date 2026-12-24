import { and, or } from "@prisma/orm-postgres/orm-client";
import { StatusCodes } from "http-status-codes";
import type { Models } from "../../../prisma/contract.d.js";
import { db } from "../../../prisma/db.js";
import { BookingStatus, PaymentMethod, PaymentStatus, PaymentType } from "../../../prisma/enums.js";
import { AppError } from "../../errors/AppError.js";
import { dayMs, getDateRange } from "../../utils/businessTime.js";
import { hasSqlState } from "../../utils/hasSqlState.js";
import { getLikePattern } from "../../utils/listQuery.js";
import type { PlainRow } from "../../utils/plainRow.js";
import type { AuthUser } from "../auth/auth.service.js";
import {
  bookingFields,
  isStaff,
  reopenExpiredBooking,
  withCurrentStatus,
  type Booking,
  type Transaction,
} from "../booking/booking.service.js";
import { getPaymentHold, getPendingExpiry } from "../booking/bookingRules.js";
import { getField } from "../slot/slot.service.js";
import {
  createGatewaySession,
  gatewayProvider,
  isGatewayAvailable,
  validateGatewayPayment,
  type GatewayPayment,
} from "./gateway.js";
import { advanceAmount, getBalance, type Balance } from "./paymentRules.js";
import type {
  GatewayReturn,
  ListPaymentsInput,
  RecordCashInput,
  RefundPaymentInput,
  StartGatewayPaymentInput,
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
type Payment = PlainRow<Pick<Models.public_Payment, (typeof paymentFields)[number]>>;
type NewPayment = Omit<Payment, "id" | "createdAt">;
type PaymentResult = { payment: Payment; bookingStatus: BookingStatus; balance: Balance };
type ListedPayment = Payment & {
  booking: Pick<Booking, "id" | "customerName" | "customerPhone" | "startAt" | "status"> | null;
  receivedBy: { name: string } | null;
};
type PaymentPage = { payments: ListedPayment[]; page: number; pageSize: number; total: number };
// "unconfirmed" means that SSLCommerz has not said yet whether the money arrived.
type GatewayOutcome = "paid" | "review" | "unconfirmed" | "failed" | "cancelled";

export function getPaymentInfo(): { advanceAmount: number; acceptsOnlinePayment: boolean } {
  return { advanceAmount, acceptsOnlinePayment: isGatewayAvailable() };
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
  const isReserved = booking.status === BookingStatus.Confirmed || booking.status === BookingStatus.Completed;
  return isReserved ? PaymentType.Due : PaymentType.Advance;
}

async function insertPayment(tx: Transaction, payment: NewPayment): Promise<Payment> {
  return tx.orm.public.Payment.select(...paymentFields).create(payment);
}

async function runPaymentTransaction<Result>(work: (tx: Transaction) => Promise<Result>): Promise<Result> {
  try {
    return await db.transaction(work);
  } catch (error) {
    if (hasSqlState(error, "23505")) {
      throw new AppError(StatusCodes.CONFLICT, "TRANSACTION_ID_USED", "This transaction has already been saved.");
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

// Opens an SSLCommerz page. Nothing is saved as paid until SSLCommerz reports that the money arrived.
export async function startGatewayPayment(input: StartGatewayPaymentInput, user: AuthUser): Promise<{ url: string }> {
  await db.transaction(async (tx) => {
    const { booking, payments } = await lockBooking(tx, input.bookingId);
    if (booking.userId !== user.id) {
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

    if (booking.expiresAt !== null) {
      const { createdAt, expiresAt } = booking;
      await tx.orm.public.Booking
        .where({ id: booking.id })
        .updateFirst({ expiresAt: getPaymentHold({ createdAt, expiresAt }, new Date()) });
    }
  });

  const url = await createGatewaySession({
    ...input,
    customer: { name: user.name, email: user.email, phone: user.mobileNumber },
  });
  return { url };
}

// Payments that could not be saved because SSLCommerz or the database did not answer, with the time each one came in.
// A restart clears this list, so the log keeps each reference too.
const waitingPayments = new Map<string, number>();

// The customer's browser and SSLCommerz's own notice can both report the same payment.
export async function recordGatewayPayment(validationId: string): Promise<Payment> {
  try {
    const payment = await saveGatewayPayment(await validateGatewayPayment(validationId));
    waitingPayments.delete(validationId);
    return payment;
  } catch (error) {
    if (error instanceof AppError && error.code !== "GATEWAY_ERROR") {
      // SSLCommerz answered, so another try would end the same way.
      waitingPayments.delete(validationId);
      console.error("A gateway payment was refused:", error.code, JSON.stringify(validationId));
    } else if (!waitingPayments.has(validationId)) {
      waitingPayments.set(validationId, Date.now());
      console.error("A gateway payment waits for another try:", JSON.stringify(validationId));
    }
    throw error;
  }
}

// Runs every minute, so a short outage does not lose a payment. It gives up after a day.
export async function retryWaitingPayments(): Promise<void> {
  await Promise.all([...waitingPayments].map(async ([validationId, since]) => {
    if (Date.now() - since > dayMs) {
      waitingPayments.delete(validationId);
      return;
    }
    await recordGatewayPayment(validationId).catch(() => undefined);
  }));
}

async function saveGatewayPayment(gatewayPayment: GatewayPayment): Promise<Payment> {
  const { bookingId, transactionId, amount, isRisky } = gatewayPayment;
  const { id: fieldId } = await getField();

  return runPaymentTransaction(async (tx) => {
    // Late money may take the time back for an expired booking, so the field is locked first, as for a new booking.
    await tx.orm.public.Field.where({ id: fieldId }).select("id").forNoKeyUpdate().first();
    const locked = await lockBooking(tx, bookingId);
    const known = locked.payments.find((payment) => payment.transactionId === transactionId);
    if (known) {
      return known;
    }

    const booking = await reopenExpiredBooking(tx, locked.booking);
    const payment = await insertPayment(tx, {
      bookingId,
      receivedById: null,
      amount,
      method: PaymentMethod.OnlinePayment,
      paymentProvider: gatewayProvider,
      type: getIncomingType(booking),
      transactionId,
      status: isRisky ? PaymentStatus.Pending : PaymentStatus.Paid,
    });
    await settleBooking(tx, booking, [...locked.payments, payment]);
    return payment;
  });
}

// Decides what a customer reads when they come back from SSLCommerz.
export async function finishGatewayPayment(result: GatewayReturn, validationId?: string): Promise<GatewayOutcome> {
  if (result !== "success") {
    return result;
  }
  if (!validationId) {
    return "unconfirmed";
  }
  try {
    const { status } = await recordGatewayPayment(validationId);
    if (status === PaymentStatus.Failed) return "failed";
    return status === PaymentStatus.Paid ? "paid" : "review";
  } catch {
    // The customer may have paid, so this must not read as a failed payment.
    return "unconfirmed";
  }
}

export async function recordCash(input: RecordCashInput, receivedById: string): Promise<PaymentResult> {
  return db.transaction(async (tx) => {
    const { booking, payments } = await lockBooking(tx, input.bookingId);
    assertCanPay(booking, input.amount, getBalance(booking, payments).dueLeft);

    const payment = await insertPayment(tx, {
      bookingId: booking.id,
      receivedById,
      amount: input.amount,
      method: PaymentMethod.Cash,
      paymentProvider: null,
      type: getIncomingType(booking),
      transactionId: null,
      status: PaymentStatus.Paid,
    });
    const allPayments = [...payments, payment];
    return toResult(payment, await settleBooking(tx, booking, allPayments), allPayments);
  });
}

// SSLCommerz asks the business to check a payment that it marks as risky.
async function reviewPayment(id: string, status: PaymentStatus, receivedById: string): Promise<PaymentResult> {
  return db.transaction(async (tx) => {
    const found = await tx.orm.public.Payment.where({ id }).select("bookingId").first();
    if (!found) {
      throw new AppError(StatusCodes.NOT_FOUND, "PAYMENT_NOT_FOUND", "Payment not found.");
    }
    const { booking, payments } = await lockBooking(tx, found.bookingId);
    const payment = await tx.orm.public.Payment
      .where({ id, status: PaymentStatus.Pending })
      .select(...paymentFields)
      .updateFirst({ status, receivedById });
    if (!payment) {
      throw paymentAlreadyReviewed();
    }
    const allPayments = payments.map((other) => (other.id === id ? payment : other));
    return toResult(payment, await settleBooking(tx, booking, allPayments), allPayments);
  });
}

export async function verifyPayment(id: string, reviewedById: string): Promise<PaymentResult> {
  return reviewPayment(id, PaymentStatus.Paid, reviewedById);
}

export async function rejectPayment(id: string, reviewedById: string): Promise<PaymentResult> {
  return reviewPayment(id, PaymentStatus.Failed, reviewedById);
}

// An online refund is made in the SSLCommerz merchant panel. This saves its reference.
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
      paymentProvider: isCash ? null : gatewayProvider,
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

export async function listPayments(input: ListPaymentsInput): Promise<PaymentPage> {
  const { search, status, type, method, sort, page, pageSize } = input;
  const { startAt, endAt } = getDateRange(input, (await getField()).openTime);

  let payments = db.orm.public.Payment.where((payment) => payment.id.isNotNull());
  if (status) payments = payments.where({ status });
  if (type) payments = payments.where({ type });
  if (method) payments = payments.where({ method });
  if (startAt) payments = payments.where((payment) => payment.createdAt.gte(startAt));
  if (endAt) payments = payments.where((payment) => payment.createdAt.lt(endAt));
  if (search) {
    const pattern = getLikePattern(search);
    payments = payments.where((payment) => or(
      payment.transactionId.ilike(pattern),
      payment.booking.some((booking) => or(
        booking.customerName.ilike(pattern),
        booking.customerPhone.ilike(pattern),
      )),
    ));
  }

  const [rows, { total }] = await Promise.all([
    payments
      .select(...paymentFields)
      .include("booking", (booking) => booking.select("id", "customerName", "customerPhone", "startAt", "status"))
      .include("receivedBy", (user) => user.select("name"))
      .orderBy([
        (payment) => (sort.descending ? payment[sort.field].desc() : payment[sort.field].asc()),
        (payment) => payment.id.asc(),
      ])
      .limit(pageSize)
      .offset((page - 1) * pageSize)
      .all(),
    payments.aggregate((aggregate) => ({ total: aggregate.count() })),
  ]);
  return { payments: rows, page, pageSize, total };
}

export async function listPendingPayments(): Promise<(Payment & { booking: Booking | null })[]> {
  return db.orm.public.Payment
    .where({ status: PaymentStatus.Pending })
    .select(...paymentFields)
    .include("booking", (booking) => booking.select(...bookingFields))
    .orderBy((payment) => payment.createdAt.asc())
    .all();
}

// Money goes back after a cancellation or a late payment. A booking that takes place can have too much as well,
// when an online payment arrives after staff took the same money in cash.
export async function listRefundsDue(): Promise<(Booking & { balance: Balance })[]> {
  const bookings = await db.orm.public.Booking
    .where((booking) => or(
      and(
        booking.status.in([BookingStatus.Cancelled, BookingStatus.Expired]),
        booking.payments.some((payment) => payment.status.eq(PaymentStatus.Paid)),
      ),
      and(
        booking.status.in([BookingStatus.Confirmed, BookingStatus.Completed]),
        booking.payments.some((payment) => and(
          payment.status.eq(PaymentStatus.Paid),
          payment.method.eq(PaymentMethod.OnlinePayment),
        )),
      ),
    ))
    .select(...bookingFields)
    .include("payments", (payments) => payments.select("type", "status", "amount"))
    .orderBy((booking) => booking.startAt.asc())
    .all();
  return bookings
    .map(({ payments, ...booking }) => ({ ...booking, balance: getBalance(booking, payments) }))
    .filter(({ balance }) => balance.refundable > 0);
}
