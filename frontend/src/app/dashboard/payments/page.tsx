import type { Metadata } from "next";
import { PaymentList } from "@/features/payment/PaymentList";

export const metadata: Metadata = { title: "Payments" };

export default function PaymentsPage() {
  return <PaymentList />;
}
