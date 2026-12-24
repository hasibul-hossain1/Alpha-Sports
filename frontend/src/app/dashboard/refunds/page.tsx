import type { Metadata } from "next";
import { RefundsDue } from "@/features/payment/RefundsDue";

export const metadata: Metadata = { title: "Refunds" };

export default function RefundsPage() {
  return <RefundsDue />;
}
