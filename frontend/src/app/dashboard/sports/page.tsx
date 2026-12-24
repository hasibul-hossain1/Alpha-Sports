import type { Metadata } from "next";
import { SportList } from "@/features/sport/SportList";

export const metadata: Metadata = { title: "Sports" };

export default function SportsPage() {
  return <SportList />;
}
