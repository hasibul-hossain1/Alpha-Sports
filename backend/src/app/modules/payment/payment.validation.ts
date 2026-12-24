import { z } from "zod";
import { PaymentMethod, PaymentStatus, PaymentType } from "../../../prisma/enums.js";
import { pageFields, searchField, sortBy } from "../../utils/listQuery.js";

const amount = z.int32().min(1);
const bookingId = z.uuid();

export const paymentParamsSchema = z.object({ paymentId: z.uuid() });
export const bookingPaymentsParamsSchema = z.object({ bookingId });

export const listPaymentsSchema = z.object({
  search: searchField,
  status: z.enum(PaymentStatus).optional(),
  type: z.enum(PaymentType).optional(),
  method: z.enum(PaymentMethod).optional(),
  // Business dates. A payment counts on the day it was recorded.
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  sort: sortBy(["createdAt", "amount"]).prefault("-createdAt"),
  ...pageFields,
});

// SSLCommerz accepts payments from 10 to 500,000 taka.
export const startGatewayPaymentSchema = z.strictObject({ bookingId, amount: z.int32().min(10).max(500_000) });

export const gatewayReturnParamsSchema = z.object({ result: z.enum(["success", "failed", "cancelled"]) });

// SSLCommerz sends many more fields. They come through the customer's browser, so none of them prove a payment.
export const gatewayCallbackSchema = z.object({
  val_id: z.string().min(1).max(255).optional().catch(undefined),
  // The booking ID that was sent when the payment started.
  value_a: z.uuid().optional().catch(undefined),
});

export const recordCashSchema = z.strictObject({ bookingId, amount });

export const refundPaymentSchema = z.discriminatedUnion("method", [
  z.strictObject({ method: z.literal(PaymentMethod.Cash), bookingId, amount: amount.optional() }),
  z.strictObject({
    method: z.literal(PaymentMethod.OnlinePayment),
    bookingId,
    amount: amount.optional(),
    transactionId: z.string().trim().regex(/^[A-Za-z0-9_-]{6,50}$/, {
      message: "Enter the refund reference from the SSLCommerz merchant panel.",
    }),
  }),
]);

export type ListPaymentsInput = z.infer<typeof listPaymentsSchema>;
export type StartGatewayPaymentInput = z.infer<typeof startGatewayPaymentSchema>;
export type GatewayReturn = z.infer<typeof gatewayReturnParamsSchema>["result"];
export type RecordCashInput = z.infer<typeof recordCashSchema>;
export type RefundPaymentInput = z.infer<typeof refundPaymentSchema>;
