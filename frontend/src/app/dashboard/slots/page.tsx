import type { Metadata } from "next";
import { SlotList } from "@/features/slot/SlotList";

export const metadata: Metadata = { title: "Slots" };

export default function SlotsPage() {
  return <SlotList />;
}
