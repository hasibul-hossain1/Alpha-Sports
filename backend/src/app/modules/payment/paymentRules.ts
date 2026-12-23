import { BookingStatus, PaymentStatus, PaymentType } from "../../../prisma/enums.js";

export const advanceAmount = 500;

type BookingAmounts = { status: BookingStatus; totalAmount: number; cancellationFee: number | null };
type PaymentAmount = { type: PaymentType; status: PaymentStatus; amount: number };

export type Balance = {
  totalAmount: number;
  advanceRequired: number;
  paid: number;
  refunded: number;
  dueLeft: number;
  refundable: number;
};

export function getAdvanceRequired(totalAmount: number): number {
  return Math.min(advanceAmount, totalAmount);
}

// The business keeps nothing when it cancels, half the advance when the customer cancels
// in time, and the whole advance when the customer cancels late.
export function getCancellationFee(totalAmount: number, cancelledFor: "turf" | "customer", inTime: boolean): number {
  if (cancelledFor === "turf") return 0;
  const advance = getAdvanceRequired(totalAmount);
  return inTime ? Math.floor(advance / 2) : advance;
}

export function getBalance(booking: BookingAmounts, payments: readonly PaymentAmount[]): Balance {
  let paid = 0;
  let refunded = 0;
  for (const payment of payments) {
    if (payment.status !== PaymentStatus.Paid) continue;
    if (payment.type === PaymentType.Refund) refunded += payment.amount;
    else paid += payment.amount;
  }

  const isClosed = booking.status === BookingStatus.Cancelled || booking.status === BookingStatus.Expired;
  const kept = paid - refunded;
  const owed = isClosed ? booking.cancellationFee ?? 0 : booking.totalAmount;
  return {
    totalAmount: booking.totalAmount,
    advanceRequired: getAdvanceRequired(booking.totalAmount),
    paid,
    refunded,
    dueLeft: isClosed ? 0 : Math.max(0, owed - kept),
    refundable: Math.max(0, kept - owed),
  };
}
