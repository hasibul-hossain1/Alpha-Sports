import type { Balance, Booking, BookingStatus } from "@/features/booking/types";

export const paymentStatuses = ["Pending", "Paid", "Failed"] as const;
export const paymentTypes = ["Advance", "Due", "Refund"] as const;
export const paymentMethods = ["OnlinePayment", "Cash"] as const;

export type PaymentStatus = (typeof paymentStatuses)[number];
export type PaymentType = (typeof paymentTypes)[number];
export type PaymentMethod = (typeof paymentMethods)[number];

export type Payment = {
  id: string;
  bookingId: string;
  receivedById: string | null;
  amount: number;
  method: PaymentMethod;
  paymentProvider: string | null;
  type: PaymentType;
  transactionId: string | null;
  status: PaymentStatus;
  createdAt: string;
};

export type PaymentInfo = { advanceAmount: number; acceptsOnlinePayment: boolean };
export type BookingPayments = { balance: Balance; payments: Payment[] };
export type PaymentResult = { payment: Payment; bookingStatus: BookingStatus; balance: Balance };
export type PendingPayment = Payment & { booking: Booking | null };
export type RefundDue = Booking & { balance: Balance };

export type ListedPayment = Payment & {
  booking: Pick<Booking, "id" | "customerName" | "customerPhone" | "startAt" | "status"> | null;
  receivedBy: { name: string } | null;
};
export type PaymentPage = { payments: ListedPayment[]; page: number; pageSize: number; total: number };
