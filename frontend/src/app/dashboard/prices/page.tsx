import type { Metadata } from "next";
import { PricingRuleList } from "@/features/pricing/PricingRuleList";

export const metadata: Metadata = { title: "Special prices" };

export default function PricesPage() {
  return <PricingRuleList />;
}
