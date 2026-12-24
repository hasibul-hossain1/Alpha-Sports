import type { Metadata } from "next";
import { PendingPayments } from "@/features/payment/PendingPayments";

export const metadata: Metadata = { title: "Payments to check" };

export default function PendingPaymentsPage() {
  return <PendingPayments />;
}
