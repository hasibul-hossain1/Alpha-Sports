import type { Payment, PaymentType } from "./types";

export const typeNames: Record<PaymentType, string> = {
  Advance: "Advance",
  Due: "Remaining payment",
  Refund: "Refund",
};

export function describeMethod({ method, paymentProvider }: Pick<Payment, "method" | "paymentProvider">): string {
  return method === "Cash" ? "Cash" : (paymentProvider ?? "Online");
}
