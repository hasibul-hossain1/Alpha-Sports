import { z } from "zod";
import { PaymentMethod } from "../../../prisma/enums.js";

export const sendMoneyProviders = ["bKash", "Nagad"] as const;

const amount = z.int32().min(1);
const bookingId = z.uuid();
const sendMoneyFields = {
  paymentProvider: z.enum(sendMoneyProviders),
  // Stored in upper case so that the same ID cannot be entered twice.
  transactionId: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{6,30}$/, {
    message: "Enter the transaction ID from the payment message.",
  }),
};

const cash = z.strictObject({ method: z.literal(PaymentMethod.Cash) });
const sendMoney = z.strictObject({ method: z.literal(PaymentMethod.OnlinePayment), ...sendMoneyFields });

export const paymentParamsSchema = z.object({ paymentId: z.uuid() });
export const bookingPaymentsParamsSchema = z.object({ bookingId });

export const submitPaymentSchema = z.strictObject({ bookingId, amount, ...sendMoneyFields });

export const recordPaymentSchema = z.discriminatedUnion("method", [
  cash.extend({ bookingId, amount }),
  sendMoney.extend({ bookingId, amount }),
]);

export const refundPaymentSchema = z.discriminatedUnion("method", [
  cash.extend({ bookingId, amount: amount.optional() }),
  sendMoney.extend({ bookingId, amount: amount.optional() }),
]);

// The amount that arrived, when it differs from what the customer entered.
export const verifyPaymentSchema = z.strictObject({ amount: amount.optional() });

export type SubmitPaymentInput = z.infer<typeof submitPaymentSchema>;
export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
export type RefundPaymentInput = z.infer<typeof refundPaymentSchema>;
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
